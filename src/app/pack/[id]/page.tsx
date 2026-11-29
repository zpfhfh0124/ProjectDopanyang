import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PackDetail from "@/components/PackDetail";
import { PACKS, getPack } from "@/data/packs";

// 팩 목록이 지금은 코드 안 데이터라 빌드할 때 모든 상세 페이지를 미리 만든다
export function generateStaticParams() {
  return PACKS.map((p) => ({ id: String(p.id) }));
}

export async function generateMetadata({ params }: PageProps<"/pack/[id]">): Promise<Metadata> {
  const pack = getPack(Number((await params).id));
  return { title: pack ? `${pack.name} · 도파냥` : "도파냥" };
}

/** 팩 상세: 팩 목록에서 팩 그림을 누르면 열린다 */
export default async function PackPage({ params }: PageProps<"/pack/[id]">) {
  const pack = getPack(Number((await params).id));
  if (!pack) notFound();
  return <PackDetail packId={pack.id} />;
}
