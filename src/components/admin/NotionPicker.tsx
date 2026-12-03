"use client";

import { useEffect, useMemo, useState } from "react";
import { wonText } from "@/components/Coins";
import type { Grade, LineupCard } from "@/data/packs";
import type { NotionPrize, NotionPrizesResponse } from "@/lib/notion/prizes";
import { SmallButton, inputCls } from "./fields";

/** 앱 등급 색 → 노션 등급 (처음 필터 값) */
const NOTION_GRADE: Record<Grade, string> = { S: "S", A: "A", B: "B", C: "C", D: "하위" };
const NOTION_GRADES = ["S", "A", "B", "C", "하위"];

/** 한 번 불러온 목록은 화면을 닫았다 열어도 다시 쓰고, '새로고침'으로만 다시 부른다 */
let cached: NotionPrize[] | null = null;

/** 노션 '경품 목록'에서 카드를 골라 한 등수에 넣는 창 */
export default function NotionPicker({
  grade,
  rank,
  existing,
  stockMode,
  onAdd,
  onClose,
}: {
  grade: Grade;
  rank: number;
  existing: LineupCard[];
  stockMode: boolean;
  /** 고른 카드들과 그 재고 합 (재고를 더하기로 했을 때만, 아니면 0) */
  onAdd: (cards: LineupCard[], addStock: number) => void;
  onClose: () => void;
}) {
  const [prizes, setPrizes] = useState<NotionPrize[] | null>(cached);
  const [error, setError] = useState<{ msg: string; setup?: boolean } | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [gradeFilter, setGradeFilter] = useState(NOTION_GRADE[grade]);
  const [query, setQuery] = useState("");
  const [hideSoldOut, setHideSoldOut] = useState(true);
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
      (prizes ?? []).filter(
        (p) =>
          (gradeFilter === "전체" || p.grade === gradeFilter) &&
          (!hideSoldOut || p.status !== "품절") &&
          (!query.trim() || p.name.toLowerCase().includes(query.trim().toLowerCase())),
      ),
    [prizes, gradeFilter, hideSoldOut, query],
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
            <select className={`${inputCls.replace("w-full", "")} w-24 shrink-0`} value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)}>
              <option>전체</option>
              {NOTION_GRADES.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
            <input className={`${inputCls} min-w-0 flex-1`} placeholder="경품명 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <label className="flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
            <input type="checkbox" checked={hideSoldOut} onChange={(e) => setHideSoldOut(e.target.checked)} />
            품절 숨기기
          </label>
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
              return (
                <li key={p.id} className="border-b border-[var(--border)] last:border-b-0">
                  <label className={`flex items-center gap-2.5 py-2 ${added ? "opacity-45" : ""}`}>
                    <input type="checkbox" disabled={added} checked={picked.has(p.id)} onChange={() => toggle(p.id)} />
                    <div className="relative aspect-[5/7] w-10 shrink-0 overflow-hidden rounded bg-[var(--bg)]">
                      {/* eslint-disable-next-line @next/next/no-img-element -- 내려받은 경품 사진 */}
                      {p.image && <img src={p.image} alt="" className="absolute inset-0 size-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-semibold text-[var(--text)]">{p.name}</div>
                      <div className="flex flex-wrap gap-x-1.5 text-[11.5px] text-[var(--muted)]">
                        <span>{p.grade ?? "등급 없음"}</span>
                        {p.category && <span>· {p.category}</span>}
                        {p.price !== null && <span>· 설정가 {wonText(p.price)}</span>}
                        <span>· 재고 {p.stock ?? 0}</span>
                        {p.status && <span className={p.status === "품절" ? "text-[var(--tab-red)]" : ""}>· {p.status}</span>}
                        {added && <span>· 이미 넣음</span>}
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
