"use client";

import { useEffect, useMemo, useState } from "react";
import { wonText } from "@/components/Coins";
import type { LineupCard } from "@/data/packs";
import type { NotionPrize, NotionPrizesResponse } from "@/lib/notion/prizes";
import { SmallButton, inputCls } from "./fields";

// 노션의 '등급'은 쓰지 않는다. 같은 경품도 어느 팩에 넣느냐에 따라 몇 등인지가 달라지기 때문.

const SORTS = [
  { id: "no", label: "번호순" },
  { id: "name", label: "이름순" },
  { id: "price-desc", label: "설정가 높은순" },
  { id: "price-asc", label: "설정가 낮은순" },
  { id: "stock-desc", label: "재고 많은순" },
  { id: "stock-asc", label: "재고 적은순" },
] as const;
type SortId = (typeof SORTS)[number]["id"];

/** 정렬. 값이 없는 경품은 맨 뒤로 */
function sortPrizes(list: NotionPrize[], sort: SortId): NotionPrize[] {
  const by = (f: (p: NotionPrize) => number | null, dir: 1 | -1) =>
    [...list].sort((a, b) => {
      const x = f(a);
      const y = f(b);
      if (x === null) return y === null ? 0 : 1;
      if (y === null) return -1;
      return (x - y) * dir;
    });
  switch (sort) {
    case "no":
      return by((p) => p.no, 1);
    case "name":
      return [...list].sort((a, b) => a.name.localeCompare(b.name, "ko"));
    case "price-desc":
      return by((p) => p.price, -1);
    case "price-asc":
      return by((p) => p.price, 1);
    case "stock-desc":
      return by((p) => p.stock, -1);
    case "stock-asc":
      return by((p) => p.stock, 1);
    default:
      return list;
  }
}

/** 검색: 경품명에 들어 있거나, 숫자(#12, 12)면 번호가 같은 경품 */
function matches(p: NotionPrize, q: string) {
  const n = q.replace(/^#/, "");
  if (/^\d+$/.test(n) && p.no === Number(n)) return true;
  return p.name.toLowerCase().includes(q.toLowerCase());
}

/** 한 번 불러온 목록은 화면을 닫았다 열어도 다시 쓰고, '새로고침'으로만 다시 부른다 */
let cached: NotionPrize[] | null = null;

/** 노션 '경품 목록'에서 카드를 골라 한 등수에 넣는 창 */
export default function NotionPicker({
  rank,
  existing,
  usedElsewhere,
  stockMode,
  onAdd,
  onClose,
}: {
  rank: number;
  existing: LineupCard[];
  /** 이 팩의 다른 등수에 이미 넣은 카드 (노션 id 또는 이름 → 몇 등) */
  usedElsewhere: Map<string, number>;
  stockMode: boolean;
  /** 고른 카드들과 그 재고 합 (재고를 더하기로 했을 때만, 아니면 0) */
  onAdd: (cards: LineupCard[], addStock: number) => void;
  onClose: () => void;
}) {
  const [prizes, setPrizes] = useState<NotionPrize[] | null>(cached);
  const [error, setError] = useState<{ msg: string; setup?: boolean } | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("전체");
  const [query, setQuery] = useState("");
  const [hideSoldOut, setHideSoldOut] = useState(true);
  const [sort, setSort] = useState<SortId>("no");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [addStock, setAddStock] = useState(stockMode);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res: NotionPrizesResponse = await fetch("/api/admin/notion-prizes", { cache: "no-store" }).then((r) => r.json());
      if (!res.ok) return setError({ msg: res.error, setup: res.setup });
      cached = res.prizes;
      setPrizes(res.prizes);
      setWarnings(res.warnings);
    } catch {
      setError({ msg: "서버에 연결하지 못했어요. 개발 서버가 켜져 있는지 확인해 주세요." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 창이 열릴 때 한 번 불러온다
    if (!cached) void load();
  }, []);

  const have = new Set(existing.map((c) => c.notionId ?? c.name));
  const list = useMemo(
    () =>
      sortPrizes(
        (prizes ?? []).filter(
          (p) =>
            (categoryFilter === "전체" || p.category === categoryFilter) &&
            (!hideSoldOut || p.status !== "품절") &&
            (!query.trim() || matches(p, query.trim())),
        ),
        sort,
      ),
    [prizes, categoryFilter, hideSoldOut, query, sort],
  );
  const categories = useMemo(
    () => [...new Set((prizes ?? []).map((p) => p.category).filter((c): c is string => !!c))],
    [prizes],
  );
  const chosen = (prizes ?? []).filter((p) => picked.has(p.id));
  const stockSum = chosen.reduce((s, p) => s + (p.stock ?? 0), 0);

  const toggle = (id: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/45" onClick={onClose}>
      <div
        className="flex max-h-[88dvh] w-full max-w-[480px] flex-col rounded-t-2xl bg-[var(--surface)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="노션에서 경품 고르기"
      >
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-3">
          <div className="text-[15px] font-bold text-[var(--text)]">노션 경품 → {rank}등</div>
          <div className="ml-auto flex gap-1.5">
            <SmallButton disabled={loading} onClick={load}>
              {loading ? "불러오는 중…" : "새로고침"}
            </SmallButton>
            <SmallButton onClick={onClose} ariaLabel="닫기">
              ✕
            </SmallButton>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-b border-[var(--border)] px-4 py-2.5">
          <div className="flex gap-1.5">
            <select className={`${inputCls.replace("w-full", "")} w-32 shrink-0`} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="전체">카테고리 전체</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input className={`${inputCls} min-w-0 flex-1`} placeholder="경품명 또는 번호 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="정렬"
              className={`${inputCls.replace("w-full", "")} h-8 w-32 shrink-0 text-[12.5px]`}
              value={sort}
              onChange={(e) => setSort(e.target.value as SortId)}
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
              <input type="checkbox" checked={hideSoldOut} onChange={(e) => setHideSoldOut(e.target.checked)} />
              품절 숨기기
            </label>
            <span className="ml-auto text-[12px] tabular-nums text-[var(--muted)]">{list.length}개</span>
          </div>
        </div>

        <div className="min-h-[200px] flex-1 overflow-y-auto px-4 py-2">
          {error && (
            <div className="rounded-xl border border-[#f3c2c0] bg-[#fff1f0] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#9b1c16]">
              {error.msg}
              {error.setup && (
                <div className="mt-1 text-[#5b4a14]">설정 방법은 저장소의 README &apos;노션 경품 가져오기&apos;에 있어요.</div>
              )}
            </div>
          )}
          {warnings.length > 0 && (
            <div className="mb-2 rounded-lg bg-[#fff8e1] px-3 py-2 text-[11.5px] text-[#5b4a14]">
              {warnings.slice(0, 3).map((w) => (
                <div key={w}>· {w}</div>
              ))}
            </div>
          )}
          {loading && !prizes && <div className="py-10 text-center text-[13px] text-[var(--muted)]">노션에서 불러오는 중…</div>}
          {prizes && list.length === 0 && <div className="py-10 text-center text-[13px] text-[var(--muted)]">조건에 맞는 경품이 없어요.</div>}
          <ul className="flex flex-col">
            {list.map((p) => {
              const added = have.has(p.id) || have.has(p.name);
              const otherRank = usedElsewhere.get(p.id) ?? usedElsewhere.get(p.name);
              return (
                <li key={p.id} className="border-b border-[var(--border)] last:border-b-0">
                  <label className={`flex items-center gap-2.5 py-2 ${added ? "opacity-45" : ""}`}>
                    <input type="checkbox" disabled={added} checked={picked.has(p.id)} onChange={() => toggle(p.id)} />
                    <div className="relative aspect-[5/7] w-10 shrink-0 overflow-hidden rounded bg-[var(--bg)]">
                      {/* eslint-disable-next-line @next/next/no-img-element -- 내려받은 경품 사진 */}
                      {p.image && <img src={p.image} alt="" className="absolute inset-0 size-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-semibold text-[var(--text)]">
                        {p.no !== null && <span className="mr-1 font-normal tabular-nums text-[var(--muted)]">#{p.no}</span>}
                        {p.name}
                      </div>
                      <div className="flex flex-wrap gap-x-1.5 text-[11.5px] text-[var(--muted)]">
                        {p.category && <span>{p.category}</span>}
                        {p.price !== null && <span>· 설정가 {wonText(p.price)}</span>}
                        <span>· 재고 {p.stock ?? 0}</span>
                        {p.status && <span className={p.status === "품절" ? "text-[var(--tab-red)]" : ""}>· {p.status}</span>}
                        {added && <span>· 이미 넣음</span>}
                        {!added && otherRank && <span className="text-[#8a5a00]">· {otherRank}등에 있음</span>}
                      </div>
                    </div>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex flex-col gap-2 border-t border-[var(--border)] px-4 py-3">
          {stockMode && (
            <label className="flex items-center gap-1.5 text-[12.5px] text-[var(--text)]">
              <input type="checkbox" checked={addStock} onChange={(e) => setAddStock(e.target.checked)} />
              노션 재고({stockSum}개)를 이 등수 수량에 더하기
            </label>
          )}
          <button
            type="button"
            disabled={chosen.length === 0}
            onClick={() => {
              onAdd(
                chosen.map((p) => ({ name: p.name, image: p.image, notionId: p.id })),
                stockMode && addStock ? stockSum : 0,
              );
            }}
            className="h-11 rounded-lg bg-[var(--accent)] text-[14px] font-bold text-white disabled:opacity-35"
          >
            {chosen.length ? `${chosen.length}개 넣기` : "경품을 골라 주세요"}
          </button>
        </div>
      </div>
    </div>
  );
}
