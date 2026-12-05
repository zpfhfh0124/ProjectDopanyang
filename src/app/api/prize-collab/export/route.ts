import { prizeWorkspaceAccount } from "@/lib/prize-collab/session";
import { loadPrizeWorkspace } from "@/lib/prize-collab/store";
import { prizeReply } from "@/lib/prize-collab/reply";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET() {
  if (!await prizeWorkspaceAccount()) return new Response("초대 계정으로 로그인해 주세요.", { status: 401, headers });
  try {
    return prizeReply(await loadPrizeWorkspace());
  } catch {
    return new Response("협업 저장소를 열 수 없어요.", { status: 503, headers });
  }
}
