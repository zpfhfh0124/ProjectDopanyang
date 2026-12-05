import { loginPrizeWorkspace, logoutPrizeWorkspace, prizeWorkspaceAccount } from "@/lib/prize-collab/session";
import { loadPrizeWorkspace, savePrizePrice } from "@/lib/prize-collab/store";
import { isWon } from "@/lib/prize-collab/types";

const respond = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const unauthorized = () => respond({ error: "초대 계정으로 로그인해 주세요." }, 401);
const unavailable = () => respond({ error: "협업 저장소를 열 수 없어요. 관리자에게 알려주세요." }, 503);

async function jsonBody(request: Request): Promise<Record<string, unknown> | null> {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return null;
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

export async function GET() {
  const account = await prizeWorkspaceAccount();
  if (!account) return unauthorized();
  try {
    return respond({ account, workspace: await loadPrizeWorkspace() });
  } catch {
    return unavailable();
  }
}

export async function POST(request: Request) {
  const body = await jsonBody(request);
  if (!body) return respond({ error: "로그인 정보를 확인해 주세요." }, 400);
  const result = await loginPrizeWorkspace(body.account, body.key);
  if (result === "unconfigured") return respond({ error: "초대 계정 설정을 관리자에게 확인해 주세요." }, 503);
  if (result === "invalid") return respond({ error: "계정과 접속 키를 확인해 주세요." }, 401);
  return respond({ ok: true });
}

export async function PATCH(request: Request) {
  if (!await prizeWorkspaceAccount()) return unauthorized();
  const body = await jsonBody(request);
  if (!body || typeof body.id !== "string" || !isWon(body.revision)
      || body.revision === Number.MAX_SAFE_INTEGER
      || (body.sale_price !== null && !isWon(body.sale_price))) {
    return respond({ error: "설정가는 원 단위의 0 이상 정수 또는 빈칸이어야 해요." }, 400);
  }
  try {
    const result = await savePrizePrice(body.id, body.revision, body.sale_price);
    if (result.status === "missing") return respond({ error: "상품을 찾을 수 없어요." }, 404);
    if (result.status === "conflict") return respond({ item: result.item }, 409);
    return respond({ item: result.item });
  } catch {
    return unavailable();
  }
}

export async function DELETE(request: Request) {
  if (!await jsonBody(request)) return respond({ error: "잘못된 요청이에요." }, 400);
  await logoutPrizeWorkspace();
  return respond({ ok: true });
}
