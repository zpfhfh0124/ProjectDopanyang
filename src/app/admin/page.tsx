import type { Metadata } from "next";
import CatalogAdmin from "@/components/admin/CatalogAdmin";

export const metadata: Metadata = { title: "상품 관리 · 도파냥" };

/** 운영자용 상품(팩·경품) 세팅 화면. 출시 때는 관리자 로그인 뒤에만 열리게 해야 한다. */
export default function AdminPage() {
  return <CatalogAdmin />;
}
