import { cookieName, createPrizeSession, lifetime, readPrizeSession } from "../../src/lib/prize-collab/auth";
import { prizeReply } from "../../src/lib/prize-collab/reply";
import { isWon, type CollaborativePrize, type PrizeWorkspace } from "../../src/lib/prize-collab/types";

type Statement = {
  bind(...parameters: (string | number | null)[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
};
type Environment = {
  PRIZES: { prepare(sql: string): Statement };
  ASSETS: { fetch(request: Request): Promise<Response> };
  PRIZE_COLLAB_ACCOUNTS?: string;
  PRIZE_COLLAB_SESSION_SECRET?: string;
};

const endpoint = "/api/prize-collab";
const columns = "id, name, image, cost, sale_price, revision";
const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const cookie = (value: string, maxAge: number) =>
  `${cookieName}=${value}; Path=${endpoint}; Max-Age=${maxAge}; Secure; HttpOnly; SameSite=Strict`;
const respond = (value: unknown, status = 200, setCookie?: string) =>
  Response.json(value, {
    status,
    headers: setCookie ? { ...privateHeaders, "Set-Cookie": setCookie } : privateHeaders,
  });
const unauthorized = () => respond({ error: "초대 계정으로 로그인해 주세요." }, 401);

async function loadWorkspace(env: Environment): Promise<PrizeWorkspace> {
  const { results } = await env.PRIZES.prepare(`SELECT ${columns} FROM collaborative_prizes ORDER BY position`).all<CollaborativePrize>();
  return { version: 1, category: "포켓몬 팩", items: results };
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return null;
  if (request.headers.get("sec-fetch-site") === "cross-site") return null;
  try {
    const body = await request.text();
    if (body.length > 2048) return null;
    const value: unknown = JSON.parse(body);
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

async function api(request: Request, env: Environment, route: string) {
  const secret = env.PRIZE_COLLAB_SESSION_SECRET;
  const accounts = env.PRIZE_COLLAB_ACCOUNTS;
  const prefix = `${cookieName}=`;
  const session = request.headers.get("cookie")?.split(";").map((entry) => entry.trim())
    .find((entry) => entry.startsWith(prefix))?.slice(prefix.length) ?? "";

  if (route === endpoint && request.method === "POST") {
    const input = await readBody(request);
    if (!input) return respond({ error: "로그인 정보를 확인해 주세요." }, 400);
    const result = createPrizeSession(input.account, input.key, secret, accounts);
    if (result.status === "unconfigured") return respond({ error: "초대 계정 설정을 관리자에게 확인해 주세요." }, 503);
    if (result.status === "invalid") return respond({ error: "계정과 접속 키를 확인해 주세요." }, 401);
    return respond({ ok: true }, 200, cookie(result.value, lifetime));
  }

  const account = readPrizeSession(session, secret, accounts);
  if (!account) return unauthorized();

  if (route === `${endpoint}/export` && request.method === "GET") return prizeReply(await loadWorkspace(env));
  if (route !== endpoint) return respond({ error: "주소를 확인해 주세요." }, 404);
  if (request.method === "GET") return respond({ account, workspace: await loadWorkspace(env) });
  if (request.method === "DELETE") {
    if (!await readBody(request)) return respond({ error: "잘못된 요청이에요." }, 400);
    return respond({ ok: true }, 200, cookie("", 0));
  }
  if (request.method !== "PATCH") return respond({ error: "지원하지 않는 요청이에요." }, 405);

  const body = await readBody(request);
  if (!body || typeof body.id !== "string" || !/^\d{1,12}$/.test(body.id) || !isWon(body.revision)
      || body.revision === Number.MAX_SAFE_INTEGER || (body.sale_price !== null && !isWon(body.sale_price))) {
    return respond({ error: "설정가는 원 단위의 0 이상 정수 또는 빈칸이어야 해요." }, 400);
  }
  const item = await env.PRIZES.prepare(
    `UPDATE collaborative_prizes SET sale_price = ?, revision = revision + 1 WHERE id = ? AND revision = ? RETURNING ${columns}`,
  ).bind(body.sale_price, body.id, body.revision).first<CollaborativePrize>();
  if (item) return respond({ item });
  const current = await env.PRIZES.prepare(`SELECT ${columns} FROM collaborative_prizes WHERE id = ?`)
    .bind(body.id).first<CollaborativePrize>();
  return current ? respond({ item: current }, 409) : respond({ error: "상품을 찾을 수 없어요." }, 404);
}

const worker = {
  async fetch(request: Request, env: Environment) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith(endpoint)) return await api(request, env, url.pathname);
      if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/prize-collab")) {
        url.pathname = "/index.html";
        const asset = await env.ASSETS.fetch(new Request(url, request));
        const response = new Response(asset.body, asset);
        response.headers.set("X-Robots-Tag", "noindex, nofollow");
        response.headers.set("Content-Security-Policy",
          "default-src 'self'; img-src 'self' https://kream-phinf.pstatic.net; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
        return response;
      }
      if (request.method === "GET" && (url.pathname === "/app.js" || url.pathname === "/app.css")) {
        return env.ASSETS.fetch(request);
      }
      return new Response("Not found", { status: 404, headers: privateHeaders });
    } catch (error) {
      console.error("Prize collaboration request failed:", error instanceof Error ? error.name : "Unknown error");
      return respond({ error: "협업 저장소를 열 수 없어요. 잠시 뒤 다시 시도해 주세요." }, 503);
    }
  },
};

export default worker;
