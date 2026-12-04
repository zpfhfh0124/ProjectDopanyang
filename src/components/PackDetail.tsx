"use client";

import Image from "next/image";
import Link from "next/link";
import { CoinAmount, wonText } from "@/components/Coins";
import { useGacha } from "@/components/gacha/GachaProvider";
import { GRADE_STYLE, GRADE_TEXT, isLightGrade } from "@/components/gacha/PrizeCard";
import { findPack, useCatalog } from "@/lib/catalog/store";
import { COMMON_NOTES, lineupOf, packGrades, packTags, type Grade, type LineupCard, type Pack } from "@/data/packs";
import { checkDraw, liveOdds, packState } from "@/lib/gacha/engine";

const num = (n: number) => n.toLocaleString("ko-KR");

const DISPLAY_CRITERIA = [
  "환원율과 최저 보장에 표시되는 가치는 카드 매입 시 서비스 내에서 지급되는 코인 기준이에요. 1브론즈는 1원에 해당하며, 표시 가치는 실제 카드 거래 시세와 다를 수 있어요.",
  "환원율은 등급별로 뽑기 확률과 매입 코인 가치를 곱해 더한 뒤, 1회 뽑기 가격으로 나눈 비율이에요. 뽑기 한 번의 결과는 달라질 수 있어요.",
  "‘이득확정’은 사용한 코인보다 많은 매입 코인이 보장된다는 뜻이에요. ‘최저 보장’은 표시된 코인 가치보다 낮은 상품이 포함되어 있지 않다는 뜻이에요. 둘 다 매입 코인 기준이에요.",
];

const DRAW_BUTTONS = [
  { count: 1, label: "1회 뽑기", className: "bg-[var(--accent)]" },
  { count: 10, label: "10회 뽑기", className: "bg-[var(--accent)]" },
  { count: 100, label: "100회 뽑기", className: "bg-[#111111]" },
];

/** 팩 상세 화면: 배너, 이름, 안내, 등수별 카드, 주의사항. 가격·남은 수량·뽑기 버튼은 하단 고정 */
export default function PackDetail({ packId }: { packId: number }) {
  const pack = findPack(useCatalog(), packId);
  if (!pack) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-16 text-[14px] text-[var(--muted)]">
        없는 팩이에요. 판매가 끝났거나 번호가 바뀌었을 수 있어요.
        <Link href="/" className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-semibold text-[var(--text)]">
          목록으로
        </Link>
      </div>
    );
  }
  return <PackDetailView pack={pack} />;
}

function PackDetailView({ pack }: { pack: Pack }) {
  const { state, busy, startDraw, showOdds } = useGacha();
  const ps = packState(state, pack);
  const odds = liveOdds(state, pack);
  const ratio = pack.total > 0 ? ps.left / pack.total : 0;
  const soldOut = ps.left <= 0;
  const grades = packGrades(pack);

  return (
    <div className="pb-[164px]">
      {/* 뒤로 */}
      <div className="flex h-10 items-center px-2">
        <Link href="/" className="flex items-center gap-1 rounded-lg px-2 py-1 text-[14px] font-semibold text-[var(--text)] active:opacity-60">
          <span aria-hidden className="text-lg leading-none">‹</span> 목록
        </Link>
      </div>

      {/* 배너 */}
      <div className="relative aspect-[1402/1122] w-full overflow-hidden" style={{ background: pack.themeColor }}>
        <Image
          src={pack.art}
          alt={`${pack.name} 팩 그림`}
          fill
          sizes="(max-width: 480px) 100vw, 480px"
          className={`object-cover ${soldOut ? "grayscale" : ""}`}
          unoptimized={pack.art.endsWith(".svg")}
          preload
        />
        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-3xl font-black tracking-widest text-white">
            매진
          </div>
        )}
      </div>

      {/* 이름 */}
      <section className="flex flex-col gap-2.5 bg-[var(--surface)] px-4 py-4">
        <div className="flex flex-wrap gap-1">
          {packTags(pack).map((t) => (
            <span key={t} className="rounded border border-[var(--border)] px-1.5 py-0.5 text-[11px] text-[var(--muted)]">
              {t}
            </span>
          ))}
        </div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[12px] text-[var(--muted)]">{pack.category}</div>
            <h1 className="text-xl font-extrabold leading-tight text-[var(--text)]">{pack.name}</h1>
          </div>
          <button
            type="button"
            onClick={() => showOdds(pack)}
            className="mt-1 shrink-0 text-[12.5px] text-[var(--muted)] underline underline-offset-2"
          >
            확률 보기
          </button>
        </div>

      </section>

      <section
        aria-labelledby="pack-display-criteria"
        className="mx-4 mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-[12.5px] leading-relaxed text-[var(--text)]"
      >
        <h2 id="pack-display-criteria" className="mb-2 text-[14px] font-bold">표시·산정 기준 안내</h2>
        <ul className="flex flex-col gap-2">
          {[
            ...DISPLAY_CRITERIA,
            pack.stock
              ? "전체 수량은 판매 시작 기준이에요. 상세 페이지의 확률, 환원율, 남은 수량은 현재 재고를 기준으로 표시돼요."
              : "전체 수량은 판매 시작 기준이에요. 남은 수량은 뽑을 때마다 줄지만, 확률과 환원율은 설정된 확률을 기준으로 표시돼요.",
          ].map((note) => (
            <li key={note} className="flex items-start gap-2">
              <span aria-hidden="true" className="shrink-0 font-bold text-[#a12e3e]">ⓘ</span>
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 팩별 안내 */}
      <section className="mx-4 mt-3 rounded-xl border border-[#f1dc9c] bg-[#fff8e1] px-3.5 py-3 text-[12.5px] leading-relaxed text-[#5b4a14]">
        <div className="mb-1 font-bold">이 팩 안내</div>
        <ul className="flex flex-col gap-0.5">
          <li>· 방식: {pack.stock ? "재고 방식 (남은 카드 중에서 뽑아요)" : "확률 방식 (매번 같은 확률로 뽑아요)"}</li>
          <li>· 전체 {num(pack.total)}장, 등수 {grades.length}단계</li>
          {pack.notes?.map((n) => (
            <li key={n}>· {n}</li>
          ))}
        </ul>
      </section>

      {/* 등수별 카드 */}
      {grades.map((g, i) => (
        <TierSection
          key={g}
          pack={pack}
          grade={g}
          rank={i + 1}
          odds={odds[g]}
          left={ps.stock ? ps.stock[g] ?? 0 : undefined}
        />
      ))}

      {/* 주의사항 */}
      <section className="mx-4 mt-8 border-t border-[var(--border)] pt-4">
        <h2 className="text-[14px] font-bold text-[var(--text)]">주의사항</h2>
        <ul className="mt-2 flex flex-col gap-1.5 text-[12px] leading-relaxed text-[var(--muted)]">
          {COMMON_NOTES.map((n) => (
            <li key={n}>· {n}</li>
          ))}
        </ul>
        <p className="mt-3 text-[11.5px] text-[var(--muted)]">
          데모예요. 카드 그림은 임시 그림이고, 실제 결제와 배송은 없어요.
        </p>
      </section>

      {/* 가격·남은 수량·뽑기: 스크롤해도 하단 메뉴 바로 위에 고정 */}
      <div className="fixed inset-x-0 bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-[480px] flex-col gap-2.5 border-t border-[var(--border)] bg-[var(--surface)] px-4 pb-3 pt-3 shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
        <div className="flex items-end justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[13px] text-[var(--muted)]">1회</span>
            <CoinAmount amount={pack.price} size={20} className="text-[22px] font-extrabold text-[var(--text)]" />
            <span className="text-[12px] text-[var(--muted)]">({wonText(pack.price)})</span>
          </div>
        </div>

        <div>
          <div className="h-2 overflow-hidden rounded bg-[var(--border)]">
            <div className="h-full rounded bg-[var(--accent)] transition-[width]" style={{ width: `${ratio * 100}%` }} />
          </div>
          <div className="mt-1 flex justify-between text-[12.5px] text-[var(--muted)]">
            <span>남은 수량</span>
            <span className="tabular-nums">
              {num(ps.left)} / {num(pack.total)}
            </span>
          </div>
        </div>

        {soldOut ? (
          <div className="flex h-12 items-center justify-center rounded-lg bg-[var(--border)] text-[15px] font-bold text-[var(--muted)]">
            모두 팔려서 판매가 끝났어요
          </div>
        ) : (
          <div className="flex h-12 gap-2">
            {DRAW_BUTTONS.map((b) => {
              const blocked = checkDraw(state, pack, b.count);
              return (
                <button
                  key={b.count}
                  type="button"
                  disabled={busy}
                  onClick={() => startDraw(pack, b.count)}
                  title={blocked === "SOLD_OUT" ? "남은 수량이 부족해요" : blocked ? "코인이 부족해요" : undefined}
                  className={`flex-1 rounded-lg text-[14px] font-bold text-white active:brightness-90 ${b.className} ${
                    blocked ? "opacity-40" : ""
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/** 1등, 2등... 한 단계: 제목, 확률·남은 개수·가치, 카드 그림 격자 */
function TierSection({
  pack,
  grade,
  rank,
  odds,
  left,
}: {
  pack: Pack;
  grade: Grade;
  rank: number;
  odds: number;
  left?: number;
}) {
  const cards = lineupOf(pack, grade);
  // 1등은 한 줄에 2장, 2등은 3장, 그 아래는 4장. 마지막 줄이 덜 차면 가운데 정렬
  const cols = rank === 1 ? 2 : rank === 2 ? 3 : 4;
  const gap = 8;
  const width = `calc((100% - ${gap * (cols - 1)}px) / ${cols})`;
  const value = pack.value[grade] ?? 0;

  return (
    <section className="mt-8 px-4" aria-label={`${rank}등`}>
      <div className="flex flex-col items-center">
        <h2
          className="bg-clip-text text-[34px] font-black leading-none text-transparent"
          style={{
            // 흰색(4등) 제목은 바탕에 묻혀서 회색 글자로
            backgroundImage: rank === 1 ? GRADE_STYLE.S : `linear-gradient(${isLightGrade(grade) ? "#8a93a8" : GRADE_STYLE[grade]}, ${isLightGrade(grade) ? "#8a93a8" : GRADE_STYLE[grade]})`,
          }}
        >
          {rank}등
        </h2>
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 text-[12px] text-[var(--muted)]">
          <span>확률 {odds.toFixed(2)}%</span>
          {left !== undefined && <span>· 남은 {num(left)}장</span>}
          <span className="inline-flex items-center gap-1">
            · 가치 <CoinAmount amount={value} size={12} />
          </span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap justify-center" style={{ gap }}>
        {cards.map((c) => (
          <div key={c.name} style={{ width }}>
            <CardTile card={c} grade={grade} rank={rank} big={rank === 1} />
          </div>
        ))}
      </div>
    </section>
  );
}

/** 카드 한 장. 그림이 없으면 등급 색 임시 카드 */
function CardTile({ card, grade, rank, big }: { card: LineupCard; grade: Grade; rank: number; big: boolean }) {
  return (
    <figure className="flex flex-col gap-1">
      <div
        className={`relative aspect-[5/7] w-full overflow-hidden rounded-lg ${rank === 1 ? "gacha-s-glow" : ""} ${
          isLightGrade(grade) ? "border border-[#cfd5e3]" : ""
        }`}
        style={{ background: GRADE_STYLE[grade] }}
      >
        {card.image ? (
          <Image src={card.image} alt={card.name} fill sizes="(max-width: 480px) 50vw, 240px" className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ color: GRADE_TEXT[grade] }}>
            {rank === 1 && <div className="gacha-shine absolute inset-0" />}
            <div className={`relative font-black leading-none drop-shadow ${big ? "text-4xl" : "text-xl"}`}>{rank}등</div>
            <div className={`relative mt-1 opacity-80 ${big ? "text-[12px]" : "text-[9px]"}`}>카드 그림 준비 중</div>
          </div>
        )}
      </div>
      <figcaption className={`truncate text-center text-[var(--muted)] ${big ? "text-[12px]" : "text-[10.5px]"}`}>
        {card.name}
      </figcaption>
    </figure>
  );
}
