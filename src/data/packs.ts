// 팩 마스터 데이터. Unity 프로토타입(GachaCatalog.cs)의 값을 그대로 옮겼다.
// 나중에는 서버에서 받아 온다. 남은 수량과 재고처럼 뽑을 때마다 바뀌는 값은
// 여기 없고 src/lib/gacha/engine.ts 의 GachaState 에 있다.

export type Grade = "S" | "A" | "B" | "C" | "D";

/** 표시 순서 (S상부터) */
export const GRADES: Grade[] = ["S", "A", "B", "C", "D"];

export type PerGrade = Partial<Record<Grade, number>>;

export type Pack = {
  id: number;
  category: string;
  name: string;
  /** 1회 가격 (원 = 브론즈 단위). 100원 = 1실버, 10,000원 = 1골드 */
  price: number;
  total: number;
  themeColor: string;
  /** 팩 그림 경로 (public 아래). 바꾸려면 public/packs/ 에 png·jpg를 넣고 이 값만 고치면 된다. */
  art: string;
  /** 재고 방식: 등급별 처음 재고. 확률 방식이면 없음. */
  stock?: PerGrade;
  /** 확률 방식: 등급별 확률(%). */
  odds?: PerGrade;
  /** 등급별 가치 (원 = 브론즈 단위, 100원 = 1실버, 10,000원 = 1골드). 없는 등급은 빠짐. */
  value: PerGrade;
  /** 직접 붙이는 필터 태그 (FILTER_TAGS 중에서). 가격 태그는 packTags()가 데이터로 계산해 더한다. */
  tags: string[];
  /** 상세 화면 등급별 카드 목록. 없으면 lineupOf()가 임시 카드를 만든다. */
  lineup?: Partial<Record<Grade, LineupCard[]>>;
  /** 상세 화면에 이 팩만의 안내 (공통 주의사항 위에 나옴) */
  notes?: string[];
  /** true면 목록에 안 보임 (관리자 화면의 '판매 중지') */
  hidden?: boolean;
};

/** 상세 화면에 보여 줄 카드 한 장. image 가 없으면 임시 카드 그림이 나온다. */
export type LineupCard = {
  name: string;
  /** public 아래 경로. 예: "/cards/pack1/s-01.jpg" */
  image?: string;
  /** 노션 '경품 목록'에서 가져온 카드면 그 페이지 id */
  notionId?: string;
};

export const PACKS: Pack[] = [
  {
    id: 1,
    category: "포켓몬",
    name: "오리지널 팩",
    price: 100,
    total: 2084,
    themeColor: "#2f5bff",
    art: "/packs/pack1.svg",
    stock: { S: 100, A: 1984 },
    value: { S: 1000, A: 50 },
    tags: ["신규", "라스트 원", "10배"],
    notes: ["처음 이용하는 분을 위한 저렴한 팩이에요."],
  },
  {
    id: 2,
    category: "포켓몬",
    name: "마일드 오리파",
    price: 10000,
    total: 667,
    themeColor: "#6b3fd6",
    art: "/packs/pack2.svg",
    stock: { S: 100, A: 567 },
    value: { S: 50000, A: 2400 },
    tags: ["이벤트", "BOX", "1일 1회 한정"],
  },
  {
    id: 3,
    category: "포켓몬",
    name: "하이클래스 오리파",
    price: 300,
    total: 500,
    themeColor: "#0f8a6a",
    art: "/packs/pack3.svg",
    odds: { S: 2, A: 8, B: 30, C: 60 },
    value: { S: 5000, A: 900, B: 250, C: 60 },
    tags: ["신규", "1/2 확률"],
  },
  {
    id: 4,
    category: "포켓몬",
    name: "전설의 포켓몬",
    price: 250000,
    total: 90,
    themeColor: "#b4291f",
    art: "/packs/pack4.svg",
    stock: { S: 1, A: 5, B: 24, C: 60 },
    value: { S: 1800000, A: 1000000, B: 500000, C: 6000 },
    tags: ["이벤트", "랭크 전용", "라스트 원"],
    notes: ["90장 한정 팩이에요. 1등은 단 1장뿐이에요.", "1인당 하루 10회까지만 뽑을 수 있어요 (출시 때 적용 예정)."],
  },
];

/** 한 팩의 최대 등수 (1등 무지개, 2등 금, 3등 파랑, 4등 흰색) */
export const MAX_RANKS = 4;

/**
 * 등급 글자를 등수 순서대로 S·A·B·C 로 다시 붙인다. 카드 색이 등수로 정해지기 때문.
 * 예전 데이터처럼 { S, D } 로 2단계인 팩은 { S, A } 가 된다.
 */
export function normalizePack(p: Pack): Pack {
  const used = GRADES.filter((g) => p.value[g] !== undefined);
  if (used.every((g, i) => g === GRADES[i])) return p;
  const remap = <T,>(rec: Partial<Record<Grade, T>> | undefined) =>
    rec && (Object.fromEntries(used.filter((g) => rec[g] !== undefined).map((g) => [GRADES[used.indexOf(g)], rec[g]])) as Partial<Record<Grade, T>>);
  return { ...p, value: remap(p.value)!, stock: remap(p.stock), odds: remap(p.odds), lineup: remap(p.lineup) };
}

export const getPack = (id: number) => PACKS.find((p) => p.id === id);

/** 이 팩에 있는 등급 (S상부터). 상세 화면에선 차례대로 1등, 2등, 3등... */
export const packGrades = (pack: Pack) => GRADES.filter((g) => pack.value[g] !== undefined);

/** 등급 → 몇 등 (1부터) */
export const rankOf = (pack: Pack, grade: Grade) => packGrades(pack).indexOf(grade) + 1;

/** 임시 카드 종류 수: 높은 등급일수록 적게 */
const PLACEHOLDER_KINDS = [3, 6, 8, 8, 8];

/** 등급별 카드 목록. 데이터에 없으면 "1등 카드 1" 같은 임시 카드로 채운다. */
export function lineupOf(pack: Pack, grade: Grade): LineupCard[] {
  const given = pack.lineup?.[grade];
  if (given?.length) return given;
  const rank = rankOf(pack, grade);
  const kinds = PLACEHOLDER_KINDS[rank - 1] ?? 8;
  return Array.from({ length: kinds }, (_, i) => ({ name: `${rank}등 카드 ${i + 1}` }));
}

/** 모든 팩에 나오는 공통 주의사항 */
export const COMMON_NOTES = [
  "뽑은 카드는 획득 상품에 보관되고, 보관 중에 코인으로 전환하거나 배송을 신청할 수 있어요.",
  "카드 그림은 예시예요. 실제 카드의 상태(흠집, 인쇄 차이 등)는 조금씩 다를 수 있어요.",
  "재고 방식 팩은 남은 카드 중에서 뽑아서, 뽑힐 때마다 확률이 바뀌어요. 지금 확률은 '확률 보기'에서 볼 수 있어요.",
  "한 번 뽑은 뒤에는 취소나 환불이 안 돼요.",
  "남은 수량이 뽑으려는 횟수보다 적으면 그 횟수로는 뽑을 수 없어요.",
  "만 19세 미만은 이용할 수 없어요.",
];

/** 등급별 확률(%). stock을 주면 그 남은 재고 기준, 없으면 처음 재고나 확률표 기준. */
export function oddsOf(pack: Pack, stock: PerGrade | undefined = pack.stock): Record<Grade, number> {
  const result = { S: 0, A: 0, B: 0, C: 0, D: 0 } as Record<Grade, number>;
  if (pack.stock) {
    const s = stock ?? {};
    const total = GRADES.reduce((sum, g) => sum + (s[g] ?? 0), 0);
    if (total > 0) for (const g of GRADES) result[g] = ((s[g] ?? 0) / total) * 100;
  } else if (pack.odds) {
    for (const g of GRADES) result[g] = pack.odds[g] ?? 0;
  }
  return result;
}

/** 환원율(%) = 등급별 (확률 × 가치) 합 ÷ 1회 가격 */
export function rtp(pack: Pack, stock?: PerGrade): number {
  const odds = oddsOf(pack, stock ?? pack.stock);
  const expected = GRADES.reduce((sum, g) => sum + (odds[g] / 100) * (pack.value[g] ?? 0), 0);
  return (expected / pack.price) * 100;
}

/** 필터 칩 순서. 직접 붙이는 태그와 계산 태그를 섞어 보여 준다. */
export const FILTER_TAGS = [
  "신규",
  "이벤트",
  "10실버 이하",
  "10골드 이상",
  "1/2 확률",
  "BOX",
  "1일 1회 한정",
  "라스트 원",
  "랭크 전용",
  "10배",
] as const;

/** 팩에 붙은 태그 전체: 직접 붙인 태그 + 가격으로 계산한 태그 */
export function packTags(pack: Pack): string[] {
  const tags = [...pack.tags];
  if (pack.price <= 1000) tags.push("10실버 이하");
  if (pack.price >= 100000) tags.push("10골드 이상");
  return tags;
}

export const SORTS = [
  { id: "recommended", label: "추천순" },
  // 정렬 칸 폭이 4글자 기준이라 이름은 4글자 이내로
  { id: "price-asc", label: "저가순" },
  { id: "price-desc", label: "고가순" },
  { id: "rtp-desc", label: "환원율순" },
  { id: "left-asc", label: "잔여순" },
] as const;

export type SortId = (typeof SORTS)[number]["id"];

/** live: 팩별 지금 환원율과 남은 비율 (뽑을 때마다 바뀌는 값) */
export function sortPacks(
  packs: Pack[],
  sort: SortId,
  live: (pack: Pack) => { rtp: number; leftRatio: number },
): Pack[] {
  const list = [...packs];
  switch (sort) {
    case "price-asc":
      return list.sort((a, b) => a.price - b.price);
    case "price-desc":
      return list.sort((a, b) => b.price - a.price);
    case "rtp-desc":
      return list.sort((a, b) => live(b).rtp - live(a).rtp);
    case "left-asc":
      return list.sort((a, b) => live(a).leftRatio - live(b).leftRatio);
    default:
      return list;
  }
}

export const CATEGORIES = ["홈", "포켓몬", "하비", "피규어"];
