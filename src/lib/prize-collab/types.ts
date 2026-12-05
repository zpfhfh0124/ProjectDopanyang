export type CollaborativePrize = {
  id: string;
  name: string;
  image: string;
  cost: number | null;
  sale_price: number | null;
  revision: number;
};

export type PrizeWorkspace = {
  version: 1;
  category: "포켓몬 팩";
  items: CollaborativePrize[];
};

export function isWon(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
