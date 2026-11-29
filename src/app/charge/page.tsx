import type { Metadata } from "next";
import ChargeView from "@/components/Charge";

export const metadata: Metadata = { title: "충전 · 도파냥" };

export default function ChargePage() {
  return <ChargeView />;
}
