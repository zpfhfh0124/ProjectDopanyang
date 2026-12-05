"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CoinAmount, wonText } from "@/components/Coins";
import { useGacha } from "@/components/gacha/GachaProvider";
import PrizeCard from "@/components/gacha/PrizeCard";
import { canCancelShip, type Prize } from "@/lib/gacha/engine";

const TABS = [
  { id: "kept", label: "획득 상품" },
  { id: "pending", label: "발송 대기" },
  { id: "done", label: "발송 완료" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const SORTS = [
  { id: "recent", label: "획득순" },
  { id: "low", label: "낮은순" },
  { id: "high", label: "높은순" },
] as const;

type SortId = (typeof SORTS)[number]["id"];

/** 획득순은 최근 것부터 (저장 순서 그대로). 낮은순·높은순은 코인 가치 기준, 같으면 최근 것부터 */
function sortPrizes(list: Prize[], sort: SortId): Prize[] {
  if (sort === "recent") return list;
  const dir = sort === "low" ? 1 : -1;
  return [...list].sort((a, b) => (a.value - b.value) * dir || b.uid - a.uid);
}

const inTab = (p: Prize, tab: TabId) => (tab === "kept" ? !p.ship : p.ship === tab);

const EMPTY: Record<TabId, string> = {
  kept: "보관 중인 카드가 없어요. 뽑기 결과에서 보관하기를 누르면 여기 모여요.",
  pending: "발송 대기 중인 카드가 없어요.",
  done: "발송 완료된 카드가 없어요.",
};

/**
 * 획득 상품 화면. 위쪽 탭: 획득 상품(보관 중) / 발송 대기 / 발송 완료.
 * 획득 상품 탭에서는 카드를 눌러 고른 뒤 아래 바에서 코인 전환이나 발송 요청을 한다.
 */
export default function PrizeList() {
  const router = useRouter();
  const { state, convertPrizes, requestShipping, cancelShipping, skipShipHour, completeShipping } = useGacha();
  const [tab, setTab] = useState<TabId>("kept");
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [sort, setSort] = useState<SortId>("recent");
  /** 발송 취소 확인 창을 띄운 카드 */
  const [cancelUid, setCancelUid] = useState<number | null>(null);
  // 발송 취소 가능 시간(1시간)을 화면에 반영하려고 30초마다 지금 시각을 갱신
  // (미리 만든 페이지에 시각이 굳지 않게 화면이 뜬 뒤에 읽는다. 그 전엔 0 = 아직 모름 → 취소 가능으로 보임)
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
    // 카드 상태가 바뀔 때(발송 요청, 1시간 경과 테스트 등)도 바로 지금 시각으로 다시 계산
  }, [state.prizes]);

  const items = sortPrizes(
    state.prizes.filter((p) => inTab(p, tab)),
    sort,
  );
  // 목록에서 사라진 카드(전환·발송)는 고른 목록에서도 뺀다
  const chosen = items.filter((p) => picked.has(p.uid));
  const chosenValue = chosen.reduce((s, p) => s + p.value, 0);
  const canAct = tab === "kept" && chosen.length > 0;

  const goBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const switchTab = (t: TabId) => {
    setTab(t);
    setPicked(new Set());
  };
  const toggle = (uid: number) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  const act = (fn: (uids: number[]) => void) => {
    fn(chosen.map((p) => p.uid));
    setPicked(new Set());
  };

  return (
    <section className={tab === "kept" ? "pb-[150px]" : tab === "pending" ? "pb-[60px]" : "pb-6"}>
      <div className="flex h-10 items-center px-2">
        <button type="button" onClick={goBack} className="flex items-center gap-1 rounded-lg px-2 py-1 text-[14px] font-semibold text-[var(--text)] active:opacity-60">
          <span aria-hidden className="text-lg leading-none">‹</span> 뒤로
        </button>
      </div>
      {/* 위쪽 탭 (스크롤할 때 헤더 아래에 고정) */}
      <nav className="sticky top-[var(--header-h)] z-10 flex border-b border-[var(--border)] bg-[var(--bg)]" aria-label="획득 상품 구분">
        {TABS.map((t) => {
          const on = t.id === tab;
          const n = state.prizes.filter((p) => inTab(p, t.id)).length;
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={on}
              onClick={() => switchTab(t.id)}
              className={`relative h-11 flex-1 text-[14px] ${on ? "font-bold text-[var(--text)]" : "text-[var(--muted)]"}`}
            >
              {t.label}
              {n > 0 && <span className="ml-1 text-[12px] font-semibold text-[var(--muted)]">{n}</span>}
              {on && <span className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[var(--tab-red)]" />}
            </button>
          );
        })}
      </nav>

      {/* 장수와 정렬 */}
      <div className="flex h-10 items-center justify-between border-b border-[var(--border)] px-4">
        <span className="text-[13px] text-[var(--muted)]">
          총 <b className="text-[var(--text)]">{items.length}</b>장
        </span>
        <div className="relative flex items-center">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortId)}
            aria-label="정렬"
            className="cursor-pointer appearance-none bg-transparent py-1 pl-2 pr-5 text-[13px] font-bold text-[var(--text)] outline-none"
          >
            {SORTS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 12 16" className="pointer-events-none absolute right-0 h-3.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M2.5 6 6 2.5 9.5 6M2.5 10 6 13.5 9.5 10" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex min-h-[45dvh] flex-col items-center justify-center gap-3 px-8 text-center text-[13.5px] text-[var(--muted)]">
          {EMPTY[tab]}
          {tab === "kept" && (
            <Link href="/" className="rounded-full bg-[var(--accent)] px-4 py-2 text-[13px] font-bold text-white">
              뽑으러 가기
            </Link>
          )}
        </div>
      ) : (
        <>
          {tab === "pending" && (
            <div className="px-4 pt-3 text-[12px] text-[var(--muted)]">
              발송 준비 중이에요. 데모라 실제 배송은 없어요.
              <div className="mt-2 flex gap-1.5">
                <button
                  type="button"
                  onClick={skipShipHour}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-semibold text-[var(--text)]"
                >
                  1시간 경과 (테스트)
                </button>
                <button
                  type="button"
                  onClick={() => completeShipping(items.map((p) => p.uid))}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-semibold text-[var(--text)]"
                >
                  발송 완료 처리 (테스트)
                </button>
              </div>
            </div>
          )}
          <ul className="grid grid-cols-3 gap-2.5 px-4 pt-3">
            {items.map((p) => {
              const on = picked.has(p.uid);
              return (
                <li key={p.uid}>
                  <button
                    type="button"
                    disabled={tab !== "kept"}
                    aria-pressed={tab === "kept" ? on : undefined}
                    onClick={() => toggle(p.uid)}
                    className="relative flex w-full flex-col gap-1 text-left"
                  >
                    <div className={`w-full rounded-[11px] ${on ? "ring-[3px] ring-[var(--tab-red)]" : ""}`}>
                      <PrizeCard grade={p.grade} value={p.value} revealed size="md" />
                    </div>
                    {tab === "kept" && (
                      <span
                        className={`absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full border-2 text-[11px] font-black ${
                          on ? "border-[var(--tab-red)] bg-[var(--tab-red)] text-white" : "border-white/80 bg-black/20 text-transparent"
                        }`}
                        aria-hidden
                      >
                        ✓
                      </span>
                    )}
                    <span className="truncate text-[11.5px] text-[var(--muted)]">{p.packName}</span>
                  </button>
                  {tab === "pending" &&
                    (canCancelShip(p, now) ? (
                      <button
                        type="button"
                        onClick={() => setCancelUid(p.uid)}
                        className="mt-1 h-7 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] text-[11.5px] font-semibold text-[var(--tab-red)]"
                      >
                        발송 취소
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="mt-1 h-7 w-full cursor-not-allowed rounded-md border border-[var(--border)] bg-[var(--border)]/40 text-[11.5px] font-semibold text-[var(--muted)]"
                      >
                        발송 취소 불가
                      </button>
                    ))}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {/* 발송 취소 확인 창 */}
      {cancelUid !== null && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0a0c18]/60 px-6"
          role="dialog"
          aria-modal
          onClick={() => setCancelUid(null)}
        >
          <div className="gacha-pop w-full max-w-[320px] rounded-2xl bg-[var(--surface)] p-5 text-center" onClick={(e) => e.stopPropagation()}>
            <p className="text-[15px] font-bold leading-relaxed text-[var(--text)]">
              정말 취소하시겠습니까?
              <br />
              코인으로만 환원됩니다.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setCancelUid(null)}
                className="h-11 flex-1 rounded-lg border border-[var(--border)] text-[14px] font-bold text-[var(--text)]"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  cancelShipping([cancelUid]);
                  setCancelUid(null);
                }}
                className="h-11 flex-1 rounded-lg bg-[var(--tab-red)] text-[14px] font-bold text-white"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 발송 대기 탭 주의사항: 하단 탭 바 바로 위에 고정 */}
      {tab === "pending" && (
        <div className="fixed inset-x-0 bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom))] z-20 mx-auto max-w-[480px] border-t border-[var(--border)] bg-white">
          <p className="flex items-start gap-1.5 px-4 py-2.5 text-[11.5px] leading-snug text-[var(--muted)]">
            <span aria-hidden className="text-[var(--tab-red)]">ⓘ</span>
            1시간이 지나면 취소가 불가능하며, 상품 획득 후 1개월 동안 미발송 시 코인으로 환원됩니다. 발송까지 1 ~ 2주 이상이 소요될 수 있습니다.
          </p>
        </div>
      )}

      {/* 아래 바: 획득 상품 탭에서만. 하단 탭 바 바로 위에 고정 */}
      {tab === "kept" && (
        <div className="fixed inset-x-0 bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom))] z-20 mx-auto max-w-[480px] border-t border-[var(--border)] bg-white">
          <p className="flex items-center gap-1.5 border-b border-[var(--border)] px-4 py-2 text-[11px] leading-snug text-[var(--muted)]">
            <span aria-hidden className="text-[var(--tab-red)]">ⓘ</span>
            코인 전환 금액은 이 서비스가 정한 코인 가치예요. 실제 카드 거래 시세와 같다는 보장은 없어요.
          </p>
          <div className="flex items-center justify-between px-4 pt-2">
            <div className="flex items-center gap-1.5 text-[16px] font-extrabold text-[var(--text)]">
              <CoinAmount amount={chosenValue} size={18} />
              <span className="text-[11.5px] font-normal text-[var(--muted)]">
                {chosen.length}장 · {wonText(chosenValue)}
              </span>
            </div>
            <div className="flex gap-3 text-[13px]">
              <button
                type="button"
                disabled={items.length === 0}
                onClick={() => setPicked(new Set(items.map((p) => p.uid)))}
                className="font-semibold text-[var(--text)] disabled:opacity-40"
              >
                전체 선택
              </button>
              <button
                type="button"
                disabled={chosen.length === 0}
                onClick={() => setPicked(new Set())}
                className="text-[var(--muted)] disabled:opacity-40"
              >
                초기화
              </button>
            </div>
          </div>
          <div className="flex gap-2 px-4 pb-3 pt-2">
            <button
              type="button"
              disabled={!canAct}
              onClick={() => act(convertPrizes)}
              className="h-11 flex-1 rounded-lg bg-[var(--tab-red)] text-[14px] font-bold text-white disabled:opacity-40"
            >
              코인으로 전환
            </button>
            <button
              type="button"
              disabled={!canAct}
              onClick={() => act(requestShipping)}
              className="h-11 flex-1 rounded-lg bg-[#555b6e] text-[14px] font-bold text-white disabled:opacity-40"
            >
              발송 요청
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
