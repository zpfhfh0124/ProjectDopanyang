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
  /** 1회 가격 (브론즈 단위). */
  price: number;
  total: number;
  themeColor: string;
  /** 팩 그림 경로 (public 아래). 바꾸려면 public/packs/ 에 png·jpg를 넣고 이 값만 고치면 된다. */
  art: string;
  /** 재고 방식: 등급별 처음 재고. 확률 방식이면 없음. */
  stock?: PerGrade;
  /** 확률 방식: 등급별 확률(%). */
  odds?: PerGrade;
  /** 등급별 가치 (브론즈 단위). 없는 등급은 빠짐. */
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
  "카드의 상태 표기는 당사의 평가 기준에 따라 기재하고 있습니다. 일부 흠집 있는 상품을 포함합니다.",
  "미개봉품의 경우, 포장이 되어 있지 않은 상태의 상품도 포함됩니다. 또한 일부 상품에는 외부 박스에 손상이 있는 상품도 포함되어 있으며, 심하게 손상된 경우 상품 라인업에 ‘박스 손상’으로 기재하고 있습니다.",
  "본 오리파에서 획득하실 수 있는 상품은 모두 미사용 재고품입니다.",
  "상품에 따라 색상·사이즈·사양·소재·질감 등을 선택하실 수 없는 경우나, 보증서 등의 부속품이 포함되지 않는 경우가 있습니다. 또한 상품의 특성이나 보관·유통 상황 등에 따라 외장 또는 상품 본체에 흠집, 오염, 변형, 스티커 자국, 표기, 경년 변화 등이 보이는 경우가 있습니다.",
  "티켓, 초대권, 카탈로그 기프트 등 유효기간이 설정된 상품은 반드시 기한을 확인하신 후 기한 내에 이용해 주시기 바랍니다. 상품의 사양, 상태, 부속품, 유효기간 등을 이유로 한 반품, 환불, 교환은 불가합니다.",
  "위 내용을 양해해 주신 후 이용해 주시기 바랍니다.",
  "미개봉품의 경우, 검품 후 미개봉품을 취급하고 있으므로, 봉입품 자체에 손상이 있는 경우의 보상, 기타 고객님의 사정에 의한 환불·교환 대응은 불가합니다.",
  "상품 이미지는 참고용이며, 실물과 다를 수 있습니다.",
  "상품 라인업에 ‘예약품’으로 기재된 상품의 경우, 표기된 발매일 이후에 배송 절차가 순차적으로 시작됩니다. 상품 발매일 연기 등으로 인해 예고 없이 발송 시기가 변경될 수 있습니다.",
  "고객님의 사정에 의한 상품 환불·교환 대응은 불가합니다. 미리 양해 부탁드립니다.",
  "배출 확률은 오리파 발매 시점의 이론값에 기반하여 표시하고 있습니다. 실제 확률은 구매 시점의 봉입 상황에 따라 변동될 수 있으며, 표시된 배출 확률을 보장하는 것은 아닙니다.",
  "환원율은 오리파를 모두 구매한 경우의 이론값에 기반하여 산출하고 있습니다. 개별 추첨 결과로 얻을 수 있는 상품의 설정 포인트 금액은 당첨 상품에 따라 다르며, 모든 추첨에서 1구당 동등 금액을 보장하는 것은 아닙니다.",
  "상품 발송은 각국·지역의 법령, 통관 요건 및 수입 규제에 따라 이루어집니다. 이로 인해 발송 또는 수입이 불가능한 상품에 대해서는 발송을 취소하고, 당사가 정한 방법으로 코인으로 환원해 드립니다.",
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

export const CATEGORIES = ["홈", "포켓몬", "하비", "피규어", "치이카와", "산리오", "식품"];
