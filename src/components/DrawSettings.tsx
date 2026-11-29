"use client";

import Link from "next/link";
import { useGacha } from "@/components/gacha/GachaProvider";
import { DEFAULT_SETTINGS, type DrawSettings } from "@/lib/gacha/engine";

const ROWS: { key: keyof DrawSettings; label: string; desc: string }[] = [
  { key: "vibration", label: "진동 설정", desc: "뽑기 결과가 나올 때 진동" },
  { key: "sound", label: "효과음 설정", desc: "뽑기와 버튼 효과음" },
  { key: "push", label: "PUSH 알림 설정", desc: "신규 팩, 이벤트, 발송 소식 알림" },
  { key: "effects", label: "연출 설정", desc: "팩 개봉 연출 보기 (끄면 결과만 바로)" },
];

/** 마이페이지 > 뽑기 설정: 켜고 끄는 스위치 4개. 지금은 저장만 되고 실제 동작은 아직 연결 전 */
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
      </ul>
    </section>
  );
}
