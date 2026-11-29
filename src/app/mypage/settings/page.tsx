import type { Metadata } from "next";
import DrawSettingsView from "@/components/DrawSettings";

export const metadata: Metadata = { title: "뽑기 설정 · 도파냥" };

export default function DrawSettingsPage() {
  return <DrawSettingsView />;
}
