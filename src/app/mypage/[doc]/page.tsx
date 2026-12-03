import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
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

/** 마이페이지 아래 메뉴 화면 (문의하기, 약관 등). 지금은 준비 중 화면. 주소(params)는 Suspense 안에서 읽는다 */
export default function MypageDocPage({ params }: PageProps<"/mypage/[doc]">) {
  return (
    <>
      <div className="flex h-10 items-center px-2">
        <Link href="/mypage" className="flex items-center gap-1 rounded-lg px-2 py-1 text-[14px] font-semibold text-[var(--text)] active:opacity-60">
          <span aria-hidden className="text-lg leading-none">‹</span> 마이페이지
        </Link>
      </div>
      <Suspense fallback={<div className="min-h-[60dvh]" />}>
        <DocById params={params} />
      </Suspense>
    </>
  );
}

async function DocById({ params }: { params: PageProps<"/mypage/[doc]">["params"] }) {
  const doc = docOf((await params).doc);
  if (!doc) notFound();
  return <ComingSoon title={doc.title} desc={doc.desc} />;
}
