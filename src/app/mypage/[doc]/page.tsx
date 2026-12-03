import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ComingSoon from "@/components/ComingSoon";
import { MYPAGE_DOCS, type MypageDocId } from "@/data/mypageDocs";

const docOf = (id: string) => (Object.hasOwn(MYPAGE_DOCS, id) ? MYPAGE_DOCS[id as MypageDocId] : null);

export function generateStaticParams() {
  return Object.keys(MYPAGE_DOCS).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: PageProps<"/mypage/[doc]">): Promise<Metadata> {
  const doc = docOf((await params).doc);
  return { title: doc ? `${doc.title} · 도파냥` : "도파냥" };
}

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
      {"content" in doc ? (
        <article className="mx-4 mb-6 space-y-5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 text-sm leading-relaxed break-keep wrap-anywhere text-[var(--text)]">
          <header className="space-y-3">
            {"label" in doc.content && <p className="text-[var(--muted)]">{doc.content.label}</p>}
            <h1 className="text-xl leading-snug font-bold">{doc.content.title}</h1>
            {doc.content.introduction.map((paragraph) => (
              <p key={paragraph} className="whitespace-pre-line">{paragraph}</p>
            ))}
          </header>
          {doc.content.sections.map(({ heading, paragraphs }) => (
            <section key={heading} className="space-y-3 border-t border-[var(--border)] pt-4">
              <h2 className="text-base leading-snug font-bold">{heading}</h2>
              {paragraphs.map((paragraph) => (
                <p key={paragraph} className="whitespace-pre-line">{paragraph}</p>
              ))}
            </section>
          ))}
        </article>
      ) : (
        <ComingSoon title={doc.title} desc={doc.desc} />
      )}
    </>
  );
}
