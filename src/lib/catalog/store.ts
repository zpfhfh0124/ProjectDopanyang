// 상품(팩·경품) 목록을 꺼내 쓰는 입구.
// 지금은 운영자가 /admin 에서 고친 목록을 이 브라우저(localStorage)에 저장하고,
// 저장된 게 없으면 코드에 있는 기본 목록(src/data/packs.ts 의 PACKS)을 쓴다.
// 출시 때는 load()/saveCatalog() 만 서버 요청으로 바꾸면 화면 코드는 그대로 둘 수 있다.

import { useSyncExternalStore } from "react";
import { GRADES, MAX_RANKS, PACKS, normalizePack, type Pack } from "@/data/packs";

const KEY = "dopanyang.catalog.v1";

/** JSON 파일에 같이 넣는 형식 이름과 버전 */
export const CATALOG_FORMAT = "dopanyang-catalog";
export const CATALOG_VERSION = 1;

let cache: Pack[] | null = null;
const listeners = new Set<() => void>();

function read(): Pack[] {
  if (typeof window === "undefined") return PACKS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return PACKS;
    const parsed = parseCatalog(JSON.parse(raw));
    return parsed.ok ? parsed.packs : PACKS;
  } catch {
    return PACKS;
  }
}

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 다른 탭에서 관리자 화면으로 고치면 이 탭도 바로 바뀐다
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** 지금 쓰는 팩 목록 (화면 밖 코드용) */
export function getCatalog(): Pack[] {
  if (!cache) cache = read();
  return cache;
}

/** 지금 쓰는 팩 목록. 관리자 화면에서 저장하면 다시 그려진다. */
export function useCatalog(): Pack[] {
  return useSyncExternalStore(subscribe, getCatalog, () => PACKS);
}

export const findPack = (packs: Pack[], id: number) => packs.find((p) => p.id === id);

/** 팩 목록 저장. 브라우저 저장 공간이 꽉 차면 에러 메시지를 돌려준다. */
export function saveCatalog(packs: Pack[]): string | null {
  try {
    localStorage.setItem(KEY, JSON.stringify(packs));
  } catch {
    return "브라우저 저장 공간이 부족해요. 업로드한 그림을 줄이거나 그림 경로를 써 주세요.";
  }
  cache = packs;
  emit();
  return null;
}

/** 저장한 목록을 지우고 코드 기본 목록으로 */
export function resetCatalog() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* 무시 */
  }
  cache = null;
  emit();
}

/** 브라우저에 저장된 목록이 있는지 (기본 목록을 쓰는 중이면 false) */
export function hasSavedCatalog(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

/** JSON 파일 내용 */
export function exportCatalog(packs: Pack[]): string {
  return JSON.stringify({ format: CATALOG_FORMAT, version: CATALOG_VERSION, packs }, null, 2);
}

/** 팩 하나가 쓸 수 있는 모양인지 확인. 문제가 있으면 한국어 설명을 돌려준다. */
export function validatePack(p: Pack): string[] {
  const errors: string[] = [];
  const label = p.name ? `'${p.name}'` : `${p.id}번 팩`;
  if (!p.name?.trim()) errors.push(`${p.id}번 팩: 이름이 비어 있어요.`);
  if (!Number.isInteger(p.price) || p.price <= 0) errors.push(`${label}: 1회 가격은 1브론즈 이상이어야 해요.`);
  const okImage = (src: string) => src.startsWith("/") || src.startsWith("data:image/");
  if (!p.art) errors.push(`${label}: 팩 그림이 없어요.`);
  else if (!okImage(p.art)) errors.push(`${label}: 팩 그림 경로는 /로 시작해야 해요 (public 폴더 기준).`);
  for (const cards of Object.values(p.lineup ?? {})) {
    for (const c of cards ?? []) if (c.image && !okImage(c.image)) errors.push(`${label}: '${c.name}' 카드 그림 경로는 /로 시작해야 해요.`);
  }
  const grades = GRADES.filter((g) => p.value[g] !== undefined);
  if (grades.length === 0) errors.push(`${label}: 등수가 하나도 없어요.`);
  if (grades.length > MAX_RANKS) errors.push(`${label}: 등수는 ${MAX_RANKS}등까지만 둘 수 있어요.`);
  for (const g of grades) {
    if (!((p.value[g] ?? -1) >= 0)) errors.push(`${label}: 전환가는 0 이상이어야 해요.`);
  }
  if (p.stock) {
    const sum = grades.reduce((s, g) => s + (p.stock?.[g] ?? 0), 0);
    if (grades.some((g) => !Number.isInteger(p.stock?.[g] ?? 0) || (p.stock?.[g] ?? 0) < 0)) errors.push(`${label}: 수량은 0 이상의 정수여야 해요.`);
    if (sum <= 0) errors.push(`${label}: 전체 수량이 0이에요.`);
    if (sum !== p.total) errors.push(`${label}: 등수별 수량 합(${sum})과 전체 수량(${p.total})이 달라요.`);
  } else if (p.odds) {
    const sum = grades.reduce((s, g) => s + (p.odds?.[g] ?? 0), 0);
    if (Math.abs(sum - 100) > 0.001) errors.push(`${label}: 확률 합이 100%가 아니에요 (지금 ${+sum.toFixed(3)}%).`);
    if (!Number.isInteger(p.total) || p.total <= 0) errors.push(`${label}: 전체 수량은 1 이상이어야 해요.`);
  } else {
    errors.push(`${label}: 재고 방식인지 확률 방식인지 정해져 있지 않아요.`);
  }
  return errors;
}

/** JSON 파일(또는 저장값)을 읽어 팩 목록으로. 형식이 틀리면 이유를 돌려준다. */
export function parseCatalog(data: unknown): { ok: true; packs: Pack[] } | { ok: false; errors: string[] } {
  const list = Array.isArray(data) ? data : (data as { packs?: unknown })?.packs;
  if (!Array.isArray(list)) return { ok: false, errors: ["팩 목록(packs)을 찾을 수 없어요."] };
  const errors: string[] = [];
  const ids = new Set<number>();
  const packs: Pack[] = [];
  for (const raw of list as Pack[]) {
    const p = raw;
    if (typeof p !== "object" || p === null || typeof p.id !== "number" || typeof p.value !== "object" || p.value === null) {
      errors.push("팩 모양이 올바르지 않은 항목이 있어요.");
      continue;
    }
    if (ids.has(p.id)) errors.push(`팩 번호 ${p.id}가 겹쳐요.`);
    ids.add(p.id);
    if (!Array.isArray(p.tags)) p.tags = [];
    errors.push(...validatePack(p));
    packs.push(normalizePack(p));
  }
  return errors.length ? { ok: false, errors } : { ok: true, packs };
}
