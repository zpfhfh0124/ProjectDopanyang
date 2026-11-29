import type { Metadata } from "next";
import ComingSoon from "@/components/ComingSoon";

export const metadata: Metadata = { title: "게임 · 도파냥" };

export default function GamePage() {
  return <ComingSoon title="게임" desc="코인으로 즐기는 미니 게임이 들어올 자리예요." />;
}
