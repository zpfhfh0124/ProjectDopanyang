import type { Metadata } from "next";
import Link from "next/link";
import { BUSINESS_INFO } from "@/data/business";

export const metadata: Metadata = { title: "사업자 정보 · 도파냥" };

/** 마이페이지 > 사업자 정보. 값은 src/data/business.ts 에서 바꾼다 */
export default function BusinessInfoPage() {
  return (
    <section className="pb-6">
      <div className="flex h-10 items-center px-2">
        <Link href="/mypage" className="flex items-center gap-1 rounded-lg px-2 py-1 text-[14px] font-semibold text-[var(--text)] active:opacity-60">
          <span aria-hidden className="text-lg leading-none">‹</span> 마이페이지
        </Link>
      </div>
      <h1 className="px-4 pt-1 text-lg font-bold text-[var(--text)]">사업자 정보</h1>
      <dl className="mx-4 mt-3 overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
        {BUSINESS_INFO.map((row) => (
          <div key={row.label} className="flex gap-3 border-b border-[var(--border)] px-3.5 py-3 last:border-b-0">
            <dt className="w-[8.5rem] shrink-0 text-[13px] text-[var(--muted)]">{row.label}</dt>
            <dd className="min-w-0 flex-1 break-words text-[13.5px] font-semibold text-[var(--text)]">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
