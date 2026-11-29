"use client";

import Link from "next/link";
import { useGacha } from "@/components/gacha/GachaProvider";
import { DEFAULT_SETTINGS, type EffectLevel } from "@/lib/gacha/engine";

type ToggleKey = "vibration" | "sound" | "push";

const ROWS: { key: ToggleKey; label: string; desc: string }[] = [
  { key: "vibration", label: "진동 설정", desc: "뽑기 결과가 나올 때 진동" },
  { key: "sound", label: "효과음 설정", desc: "뽑기와 버튼 효과음" },
  { key: "push", label: "PUSH 알림 설정", desc: "신규 팩, 이벤트, 발송 소식 알림" },
];

const EFFECT_OPTIONS: { value: EffectLevel; label: string }[] = [
  { value: "all", label: "전체 보기" },
  { value: "rank3", label: "3등 이상만 보기" },
  { value: "rank2", label: "2등 이상만 보기" },
  { value: "rank1", label: "1등만 보기" },
];

/** 마이페이지 > 뽑기 설정: 스위치 3개와 연출 범위 선택. 지금은 저장만 되고 실제 동작은 아직 연결 전 */
export default function DrawSettingsView() {
  const { state, setSetting } = useGacha();
  const settings = { ...DEFAULT_SETTINGS, ...state.settings };

  return (
    <section className="pb-6">
      <div className="flex h-10 items-center px-2">
        <Link href="/mypage" className="flex items-center gap-1 rounded-lg px-2 py-1 text-[14px] font-semibold text-[var(--text)] active:opacity-60">
          <span aria-hidden className="text-lg leading-none">‹</span> 마이페이지
        </Link>
      </div>
      <h1 className="px-4 pt-1 text-lg font-bold text-[var(--text)]">뽑기 설정</h1>
      <ul className="mx-4 mt-3 overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
        {ROWS.map((r) => {
          const on = settings[r.key];
          return (
            <li key={r.key} className="flex items-center gap-3 border-b border-[var(--border)] px-3.5 py-3 last:border-b-0">
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold text-[var(--text)]">{r.label}</span>
                <span className="block text-[11.5px] text-[var(--muted)]">{r.desc}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={r.label}
                onClick={() => setSetting(r.key, !on)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-[var(--tab-red)]" : "bg-[var(--border)]"}`}
              >
                <span
                  className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-[left] ${on ? "left-[22px]" : "left-0.5"}`}
                />
              </button>
            </li>
          );
        })}
        <li className="px-3.5 py-3">
          <span className="block text-[14px] font-semibold text-[var(--text)]">연출 설정</span>
          <span className="block text-[11.5px] text-[var(--muted)]">팩 개봉 연출을 볼 등수</span>
          <div role="radiogroup" aria-label="연출 설정" className="mt-2 flex flex-col">
            {EFFECT_OPTIONS.map((o) => {
              const checked = settings.effectLevel === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => setSetting("effectLevel", o.value)}
                  className="flex items-center gap-2.5 py-2 text-left text-[13.5px] text-[var(--text)] active:opacity-60"
                >
                  <span
                    aria-hidden
                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${checked ? "border-[var(--tab-red)]" : "border-[var(--border)]"}`}
                  >
                    {checked && <span className="size-2.5 rounded-full bg-[var(--tab-red)]" />}
                  </span>
                  {o.label}
                </button>
              );
            })}
          </div>
        </li>
      </ul>
    </section>
  );
}
