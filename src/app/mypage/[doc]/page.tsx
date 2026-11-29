import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ComingSoon from "@/components/ComingSoon";
import { MYPAGE_DOCS, type MypageDocId } from "@/data/mypageDocs";

const docOf = (id: string) => (id in MYPAGE_DOCS ? MYPAGE_DOCS[id as MypageDocId] : null);

export function generateStaticParams() {
  return Object.keys(MYPAGE_DOCS).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: PageProps<"/mypage/[doc]">): Promise<Metadata> {
  const doc = docOf((await params).doc);
  return { title: doc ? `${doc.title} · 도파냥` : "도파냥" };
}

/** 마이페이지 아래 메뉴 화면 (뽑기 설정, 문의하기, 약관 등). 지금은 준비 중 화면 */
export default async function MypageDocPage({ params }: PageProps<"/mypage/[doc]">) {
  const doc = docOf((await params).doc);
  if (!doc) notFound();
  return (
    <>
      <div className="flex h-10 items-center px-2">
        <Link href="/mypage" className="flex items-center gap-1 rounded-lg px-2 py-1 text-[14px] font-semibold text-[var(--text)] active:opacity-60">
          <span aria-hidden className="text-lg leading-none">‹</span> 마이페이지
        </Link>
      </div>
      <ComingSoon title={doc.title} desc={doc.desc} />
    </>
  );
}
