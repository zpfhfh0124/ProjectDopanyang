// 운영자용: 노션 '경품 목록' 데이터베이스를 읽어서 관리자 화면에 돌려준다.
// 노션 연동 키(NOTION_TOKEN)는 서버에만 있어야 해서 브라우저가 아니라 여기서 노션을 부른다.
// 노션 사진 주소는 1시간 뒤 만료되므로 public/prizes/notion/ 에 내려받아 그 경로를 쓴다.
//
// 설정 (.env.local, 저장소에 올리지 않음):
//   NOTION_TOKEN=ntn_...            노션 내부 연동(integration) 키
//   NOTION_PRIZE_SOURCE=...         (선택) 경품 목록 데이터 소스 id. 없으면 아래 기본값
//
// 출시 전에는 관리자 로그인 확인을 반드시 넣어야 한다.

import { createHash } from "node:crypto";
import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { connection } from "next/server";
import type { NotionPrize, NotionPrizesResponse } from "@/lib/notion/prizes";

/** 도파냥 > 경품 목록 데이터 소스 */
const DEFAULT_SOURCE = "0e98b578-a942-83c3-923f-8794f617bc8b";
const NOTION_VERSION = "2025-09-03";
/** 테스트용으로 바꿀 수 있는 노션 API 주소 */
const NOTION_API = process.env.NOTION_API_URL || "https://api.notion.com/v1";
const IMAGE_DIR = path.join(process.cwd(), "public", "prizes", "notion");

type Prop = {
  type: string;
  title?: { plain_text: string }[];
  rich_text?: { plain_text: string }[];
  select?: { name: string } | null;
  number?: number | null;
  unique_id?: { prefix: string | null; number: number | null };
  files?: { name: string; type: "file" | "external"; file?: { url: string }; external?: { url: string } }[];
};
type NotionPage = { id: string; properties: Record<string, Prop> };

const text = (p?: Prop) => (p?.title ?? p?.rich_text ?? []).map((t) => t.plain_text).join("").trim();

async function notion(pathname: string, body: unknown, token: string) {
  const res = await fetch(`${NOTION_API}/${pathname}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Notion-Version": NOTION_VERSION, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.message ?? `노션 응답 ${res.status}`), { status: res.status });
  return json;
}

/** 사진을 내려받아 public 경로를 돌려준다. 같은 파일 이름이 이미 있으면 다시 받지 않는다. */
async function saveImage(pageId: string, file: NonNullable<Prop["files"]>[number]): Promise<string> {
  const url = file.type === "file" ? file.file!.url : file.external!.url;
  const ext = (path.extname(file.name || new URL(url).pathname).toLowerCase().match(/^\.(jpe?g|png|webp|gif)$/)?.[0]) ?? ".jpg";
  // 같은 사진(노션 파일 이름)이 바뀌면 새 파일로 받도록 이름에 해시를 넣는다
  const key = createHash("sha1").update(file.name || url.split("?")[0]).digest("hex").slice(0, 8);
  const name = `${pageId.replace(/-/g, "")}-${key}${ext}`;
  const target = path.join(IMAGE_DIR, name);
  const exists = await stat(target).then(() => true, () => false);
  if (!exists) {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`사진 내려받기 실패 (${res.status})`);
    await mkdir(IMAGE_DIR, { recursive: true });
    await writeFile(target, Buffer.from(await res.arrayBuffer()));
  }
  return `/prizes/notion/${name}`;
}

export async function GET(): Promise<Response> {
  await connection();
  const token = process.env.NOTION_TOKEN;
  if (!token) {
    return Response.json({
      ok: false,
      setup: true,
      error: "노션 연동 키가 없어요. 프로젝트 폴더의 .env.local 에 NOTION_TOKEN 을 넣고 서버를 다시 켜 주세요.",
    } satisfies NotionPrizesResponse);
  }
  const source = process.env.NOTION_PRIZE_SOURCE || DEFAULT_SOURCE;

  const pages: NotionPage[] = [];
  try {
    let cursor: string | undefined;
    do {
      const res = await notion(`data_sources/${source}/query`, { page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) }, token);
      pages.push(...res.results);
      cursor = res.has_more ? res.next_cursor : undefined;
    } while (cursor);
  } catch (e) {
    const status = (e as { status?: number }).status;
    const error =
      status === 401
        ? "노션 연동 키가 틀렸어요. .env.local 의 NOTION_TOKEN 을 확인해 주세요."
        : status === 404
          ? "경품 목록을 찾을 수 없어요. 노션 '경품 목록' 페이지의 ··· 메뉴 > 연결에서 이 연동을 추가해 주세요."
          : `노션에서 읽지 못했어요: ${(e as Error).message}`;
    return Response.json({ ok: false, error, setup: status === 401 || status === 404 } satisfies NotionPrizesResponse);
  }

  const warnings: string[] = [];
  const prizes: NotionPrize[] = await Promise.all(
    pages.map(async (page) => {
      const p = page.properties;
      const prize: NotionPrize = {
        id: page.id,
        no: p["번호"]?.unique_id?.number ?? null,
        name: text(p["경품명"]) || "(이름 없음)",
        category: p["카테고리"]?.select?.name ?? null,
        status: p["상태"]?.select?.name ?? null,
        price: p["설정가"]?.number ?? null,
        stock: p["재고"]?.number ?? null,
      };
      const photo = p["사진"]?.files?.[0];
      if (photo) {
        try {
          prize.image = await saveImage(page.id, photo);
        } catch (e) {
          warnings.push(`'${prize.name}' 사진: ${(e as Error).message}`);
        }
      }
      return prize;
    }),
  );

  return Response.json({ ok: true, prizes, warnings } satisfies NotionPrizesResponse);
}
