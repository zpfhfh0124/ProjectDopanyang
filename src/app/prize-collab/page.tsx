import type { Metadata } from "next";
import PrizeCollaboration from "./workspace";

export const metadata: Metadata = {
  title: "경품 설정가 협업 · 도파냥",
  robots: { index: false, follow: false },
};

export default function PrizeCollaborationPage() {
  return <PrizeCollaboration />;
}
