import type { Metadata } from "next";
import ComingSoon from "@/components/ComingSoon";

export const metadata: Metadata = { title: "충전 · 도파냥" };

export default function ChargePage() {
  return <ComingSoon title="코인 충전" desc="코인을 충전하는 화면이 들어올 자리예요." />;
}
