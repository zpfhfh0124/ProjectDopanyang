// 추첨 규칙. Unity 프로토타입 GachaEngine.cs 와 같은 규칙이다.
// 브라우저 API에 의존하지 않는 순수 함수라서, 출시 때 그대로 서버(API 라우트)로 옮기면 된다.
// 지금은 데모라 브라우저에서 돌리지만, 출시 땐 코인·재고·추첨을 반드시 서버가 정해야 한다.

import { GRADES, oddsOf, rtp, type Grade, type Pack, type PerGrade } from "@/data/packs";

export type PackState = { left: number; stock?: PerGrade };

export type Prize = {
  uid: number;
  packId: number;
  packName: string;
  grade: Grade;
  value: number;
  /** 배송 상태. 없으면 아직 보관 중(획득 상품 탭). pending=발송 대기, done=발송 완료 */
  ship?: "pending" | "done";
  /** 발송 요청한 시각 (ms). 이 시각부터 SHIP_CANCEL_MS 안에만 취소할 수 있다 */
  shipAt?: number;
};

/** 발송 요청 후 취소할 수 있는 시간: 1시간 */
export const SHIP_CANCEL_MS = 60 * 60 * 1000;

/** 지금 발송 취소할 수 있는지. 요청 시각이 없는 옛 데이터는 취소 가능으로 본다. */
export const canCancelShip = (p: Prize, now: number) =>
  p.ship === "pending" && (p.shipAt === undefined || now - p.shipAt < SHIP_CANCEL_MS);

export type GachaState = {
  points: number;
  nextUid: number;
  totalPulls: number;
  /** 보관 중인 카드 (최근 순) */
  prizes: Prize[];
  /** 팩 id → 남은 수량과 재고 */
  packs: Record<number, PackState>;
  /** 출석: 마지막 출석 날짜(YYYY-MM-DD)와 연속 일수 */
  attendance?: { last: string; streak: number };
  /** 회원 닉네임 (없으면 DEFAULT_NICKNAME) */
  nickname?: string;
};

export const DEFAULT_NICKNAME = "도파냥 회원";
/** 닉네임 최대 글자 수 */
export const NICKNAME_MAX = 10;

/** 회원 등급: 누적 뽑기 횟수 기준 (데모 기준값) */
export const TIERS = [
  { name: "Beginner", min: 0 },
  { name: "Bronze", min: 50 },
  { name: "Silver", min: 200 },
  { name: "Gold", min: 500 },
  { name: "Platinum", min: 1000 },
] as const;

export function tierOf(totalPulls: number) {
  let i = 0;
  while (i + 1 < TIERS.length && totalPulls >= TIERS[i + 1].min) i++;
  const cur = TIERS[i];
  const next = TIERS[i + 1];
  return {
    name: cur.name,
    next: next?.name ?? null,
    remaining: next ? next.min - totalPulls : 0,
    progress: next ? (totalPulls - cur.min) / (next.min - cur.min) : 1,
  };
}

/** 출석 보상: 매일 50브론즈(50원), 7일째마다 1실버(100원) 더 */
export const CHECKIN_REWARD = 50;
export const CHECKIN_WEEK_BONUS = 100;

const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** 오늘 출석. 이미 했으면 null. 하루 건너뛰면 연속 일수가 1부터 다시. */
export function checkIn(state: GachaState, today: string): { state: GachaState; reward: number; streak: number } | null {
  const a = state.attendance;
  if (a?.last === today) return null;
  const streak = a && dayDiff(a.last, today) === 1 ? (a.streak % 7) + 1 : 1;
  const reward = CHECKIN_REWARD + (streak === 7 ? CHECKIN_WEEK_BONUS : 0);
  return { state: { ...state, points: state.points + reward, attendance: { last: today, streak } }, reward, streak };
}

export const STARTING_POINTS = 5000;

export const initialState = (): GachaState => ({
  points: STARTING_POINTS,
  nextUid: 0,
  totalPulls: 0,
  prizes: [],
  packs: {},
});

export function packState(state: GachaState, pack: Pack): PackState {
  return state.packs[pack.id] ?? { left: pack.total, stock: pack.stock ? { ...pack.stock } : undefined };
}

export const liveOdds = (state: GachaState, pack: Pack) => oddsOf(pack, packState(state, pack).stock);
export const liveRtp = (state: GachaState, pack: Pack) => rtp(pack, packState(state, pack).stock);

export type DrawError = "NOT_ENOUGH_POINTS" | "SOLD_OUT";

export function checkDraw(state: GachaState, pack: Pack, count: number): DrawError | null {
  if (packState(state, pack).left < count) return "SOLD_OUT";
  if (state.points < pack.price * count) return "NOT_ENOUGH_POINTS";
  return null;
}

/** 등급 하나를 뽑는다. 재고 방식은 남은 재고 비율, 확률 방식은 확률표를 쓴다. */
export function roll(pack: Pack, ps: PackState, random: () => number): Grade {
  if (ps.stock) {
    const total = GRADES.reduce((sum, g) => sum + (ps.stock![g] ?? 0), 0);
    let y = Math.floor(random() * Math.max(1, total));
    for (const g of GRADES) {
      y -= ps.stock[g] ?? 0;
      if (y < 0) return g;
    }
    return GRADES.find((g) => (ps.stock![g] ?? 0) > 0) ?? "D";
  }
  let x = random() * 100;
  for (const g of GRADES) {
    x -= pack.odds?.[g] ?? 0;
    if (x < 0) return g;
  }
  return "C";
}

export type DrawResult = { ok: true; state: GachaState; results: Prize[] } | { ok: false; error: DrawError };

/** count 번 뽑는다. state는 바꾸지 않고 새 state를 돌려준다. */
export function draw(state: GachaState, pack: Pack, count: number, random: () => number = Math.random): DrawResult {
  const error = checkDraw(state, pack, count);
  if (error) return { ok: false, error };

  const current = packState(state, pack);
  const ps: PackState = { left: current.left, stock: current.stock ? { ...current.stock } : undefined };
  let nextUid = state.nextUid;
  const results: Prize[] = [];

  for (let i = 0; i < count; i++) {
    const grade = roll(pack, ps, random);
    if (ps.stock) ps.stock[grade] = (ps.stock[grade] ?? 0) - 1;
    ps.left--;
    results.push({ uid: ++nextUid, packId: pack.id, packName: pack.name, grade, value: Math.max(0, pack.value[grade] ?? 0) });
  }

  return {
    ok: true,
    results,
    state: {
      ...state,
      points: state.points - pack.price * count,
      nextUid,
      totalPulls: state.totalPulls + count,
      prizes: [...results].reverse().concat(state.prizes),
      packs: { ...state.packs, [pack.id]: ps },
    },
  };
}

/** 카드들을 코인으로 전환한다 (보관함에서 빠짐). 배송 신청한 카드는 전환할 수 없다. */
export function sell(state: GachaState, uids: number[]): GachaState {
  const set = new Set(state.prizes.filter((p) => uids.includes(p.uid) && !p.ship).map((p) => p.uid));
  const gained = state.prizes.filter((p) => set.has(p.uid)).reduce((sum, p) => sum + p.value, 0);
  return { ...state, points: state.points + gained, prizes: state.prizes.filter((p) => !set.has(p.uid)) };
}

/** 보관 중인 카드를 발송 대기로 옮긴다. */
export function requestShip(state: GachaState, uids: number[], now: number): GachaState {
  const set = new Set(uids);
  return {
    ...state,
    prizes: state.prizes.map((p) => (set.has(p.uid) && !p.ship ? { ...p, ship: "pending", shipAt: now } : p)),
  };
}

/** 발송 대기를 취소한다. 카드는 보관함으로 돌아가지 않고 코인으로만 환원된다. */
export function cancelShip(state: GachaState, uids: number[], now: number): { state: GachaState; refunded: number } {
  // 요청 후 1시간이 지난 카드는 취소되지 않는다
  const set = new Set(state.prizes.filter((p) => uids.includes(p.uid) && canCancelShip(p, now)).map((p) => p.uid));
  const refunded = state.prizes.filter((p) => set.has(p.uid)).reduce((sum, p) => sum + p.value, 0);
  return {
    refunded,
    state: { ...state, points: state.points + refunded, prizes: state.prizes.filter((p) => !set.has(p.uid)) },
  };
}

/** 데모 테스트용: 발송 대기 카드의 요청 시각을 ms만큼 과거로 돌린다 */
export function ageShip(state: GachaState, ms: number, now: number): GachaState {
  return {
    ...state,
    prizes: state.prizes.map((p) => (p.ship === "pending" ? { ...p, shipAt: (p.shipAt ?? now) - ms } : p)),
  };
}

/** 발송 대기 카드를 발송 완료로 (데모용. 출시 땐 운영자가 서버에서 처리) */
export function completeShip(state: GachaState, uids: number[]): GachaState {
  const set = new Set(uids);
  return { ...state, prizes: state.prizes.map((p) => (set.has(p.uid) && p.ship === "pending" ? { ...p, ship: "done" } : p)) };
}

export function restock(state: GachaState, pack: Pack): GachaState {
  const packs = { ...state.packs };
  delete packs[pack.id];
  return { ...state, packs };
}
