// 노션 '경품 목록' 데이터베이스에서 가져온 경품 한 개 (관리자 화면에서 팩 경품으로 고를 때 쓴다)
export type NotionPrize = {
  /** 노션 페이지 id */
  id: string;
  name: string;
  /** 노션 등급 그대로: S, A, B, C, 하위 */
  grade: string | null;
  category: string | null;
  /** 상태: 검토 중, 확보, 품절 */
  status: string | null;
  /** 설정가 (원) */
  price: number | null;
  /** 재고 */
  stock: number | null;
  /** 내려받은 사진 경로 (public 기준). 사진이 없거나 못 받았으면 없음 */
  image?: string;
};

export type NotionPrizesResponse =
  | { ok: true; prizes: NotionPrize[]; warnings: string[] }
  | { ok: false; error: string; setup?: boolean };
