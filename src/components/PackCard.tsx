"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { CoinAmount, wonText } from "@/components/Coins";
import { packTags, type Pack } from "@/data/packs";
import { checkDraw, liveRtp, packState } from "@/lib/gacha/engine";
import { useGacha } from "@/components/gacha/GachaProvider";

const num = (n: number) => n.toLocaleString("ko-KR");

const DRAW_BUTTONS = [
  { count: 1, label: "1회", className: "bg-[var(--accent)]" },
  { count: 10, label: "10회", className: "bg-[var(--accent)]" },
  { count: 100, label: "100회", className: "bg-[#111111]" },
];

/** 팩 카드: 팩 그림, 이름과 확률 보기, 1회 가격, 환원율, 남은 수량 막대, 1회/10회/100회 뽑기 버튼. */
export default function PackCard({ pack }: { pack: Pack }) {
  const { state, busy, startDraw, showOdds, restockPack } = useGacha();
  const ps = packState(state, pack);
  const ratio = pack.total > 0 ? ps.left / pack.total : 0;
  const soldOut = ps.left <= 0;

  return (
    <article className="overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--surface)]">
      {/* 팩 그림: public/packs/ 의 파일. 바꾸려면 data/packs.ts 의 art 값을 고친다. 누르면 상세 화면 */}
      <Link
        href={`/pack/${pack.id}`}
        aria-label={`${pack.name} 상세 보기`}
        className="relative block aspect-[1402/1122] w-full overflow-hidden active:opacity-90"
        style={{ background: pack.themeColor }}
      >
        <Image
          src={pack.art}
          alt={`${pack.name} 팩 그림`}
          fill
          sizes="(max-width: 480px) 100vw, 480px"
          className={`object-cover ${soldOut ? "grayscale" : ""}`}
          unoptimized={pack.art.endsWith(".svg")}
        />
        {/* 왼쪽 위: 이 팩의 필터 태그 */}
        <div className="absolute left-2 right-2 top-2 flex flex-wrap gap-1">
          {packTags(pack).map((t) => (
            <span
              key={t}
              className="rounded-full border bg-white/95 px-2 py-[1px] text-[10.5px] font-semibold leading-[16px] shadow-sm"
              style={{ color: tagColor(t), borderColor: tagColor(t) }}
            >
              {t}
            </span>
          ))}
        </div>
        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-2xl font-black tracking-widest text-white">
            매진
          </div>
        )}
      </Link>

      <div className="flex flex-col gap-2 px-3.5 py-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold leading-[26px] text-[var(--text)]">
            <Link href={`/pack/${pack.id}`}>{pack.name}</Link>
          </h3>
          <button
            type="button"
            onClick={() => showOdds(pack)}
            className="text-[12.5px] text-[var(--muted)] underline underline-offset-2"
          >
            확률 보기
          </button>
        </div>
        <Meta
          left={
            <span className="inline-flex items-center gap-1">
              1회 <CoinAmount amount={pack.price} />
              <span className="text-[12px]">({wonText(pack.price)})</span>
            </span>
          }
          right={`환원율 ${Math.round(liveRtp(state, pack))}%`}
        />
        <div className="h-1.5 overflow-hidden rounded-[3px] bg-[var(--border)]">
          <div className="h-full rounded-[3px] bg-[var(--accent)] transition-[width]" style={{ width: `${ratio * 100}%` }} />
        </div>
        <Meta left="남은 수량" right={`${num(ps.left)} / ${num(pack.total)}`} />

        {soldOut ? (
          <button
            type="button"
            onClick={() => restockPack(pack)}
            className="h-10 rounded-lg border border-[var(--border)] text-sm font-bold text-[var(--text)]"
          >
            재입고 (테스트)
          </button>
        ) : (
          <div className="flex h-10 gap-2">
            {DRAW_BUTTONS.map((b) => {
              const blocked = checkDraw(state, pack, b.count);
              return (
                <button
                  key={b.count}
                  type="button"
                  disabled={busy}
                  onClick={() => startDraw(pack, b.count)}
                  title={blocked === "SOLD_OUT" ? "남은 수량이 부족해요" : blocked ? "코인이 부족해요" : undefined}
                  className={`flex-1 rounded-lg text-sm font-bold text-white active:brightness-90 ${b.className} ${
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
    </article>
  );
}

/** 태그 글자·테두리 색 */
const TAG_COLOR: Record<string, string> = {
  신규: "#1f9d55",
  이벤트: "#e5322d",
  "1/2 확률": "#d6336c",
  BOX: "#6b3fd6",
  "1일 1회 한정": "#e07b00",
  "라스트 원": "#b4291f",
  "랭크 전용": "#8a6d00",
  "10배": "#2f5bff",
};
const tagColor = (t: string) => TAG_COLOR[t] ?? "#667089";

function Meta({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="flex h-5 items-center justify-between text-[13px] text-[var(--muted)]">
      <span>{left}</span>
      <span>{right}</span>
    </div>
  );
}
