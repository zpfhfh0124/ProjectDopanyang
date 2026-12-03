import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import PackDetail from "@/components/PackDetail";
import { PACKS, getPack } from "@/data/packs";

// 기본 팩은 빌드할 때 상세 페이지를 미리 만든다.
// 관리자 화면(/admin)에서 새로 만든 팩은 브라우저에만 있어서, 화면(PackDetail)이 브라우저 목록에서 찾는다.
export function generateStaticParams() {
  return PACKS.map((p) => ({ id: String(p.id) }));
}

export async function generateMetadata({ params }: PageProps<"/pack/[id]">): Promise<Metadata> {
  const pack = getPack(Number((await params).id));
  return { title: pack ? `${pack.name} · 도파냥` : "도파냥" };
}

/** 팩 상세: 팩 목록에서 팩 그림을 누르면 열린다 */
export default function PackPage({ params }: PageProps<"/pack/[id]">) {
  return (
    <Suspense
      fallback={
        <p role="status" className="px-4 py-16 text-center text-sm text-[var(--muted)]">
          팩 정보를 불러오는 중이에요.
        </p>
      }
    >
      <PackPageContent params={params} />
    </Suspense>
  );
}

async function PackPageContent({ params }: Pick<PageProps<"/pack/[id]">, "params">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return <PackDetail packId={id} />;
}
