import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export const LEGAL_SOURCES = {
  terms: "42b8b578-a942-8065-84b1-f0f09c7b3465",
  privacy: "42b8b578-a942-808f-9b9b-fef582eab87f",
} as const;

type RichText = { plain_text: string; href: string | null; annotations?: { bold?: boolean; italic?: boolean; strikethrough?: boolean } };
type BlockContent = { rich_text?: RichText[] };
type NotionBlock = { id: string; type: string; has_children: boolean; in_trash?: boolean; archived?: boolean } & Record<string, unknown>;

export type LegalBlock = {
  id: string;
  type: string;
  text: RichText[];
  children: LegalBlock[];
};
type Snapshot = { publishedAt: string; terms: LegalBlock[]; privacy: LegalBlock[] };

// The publish file is created at runtime and belongs to the server's persistent volume.
const snapshotPath = () => path.resolve(/* turbopackIgnore: true */ process.env.LEGAL_SNAPSHOT_PATH || ".local-data/legal.json");

export async function readLegalSnapshot(): Promise<Snapshot | null> {
  try {
    return JSON.parse(await readFile(/* turbopackIgnore: true */ snapshotPath(), "utf8")) as Snapshot;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

const supported = new Set([
  "paragraph", "heading_1", "heading_2", "heading_3", "quote", "callout",
  "bulleted_list_item", "numbered_list_item", "divider", "toggle",
]);

export async function fetchLegalPage(id: string, token: string, signal: AbortSignal): Promise<LegalBlock[]> {
  async function childrenOf(parent: string): Promise<LegalBlock[]> {
    const blocks: LegalBlock[] = [];
    let cursor: string | null = null;
    do {
      const base = process.env.NOTION_API_URL || "https://api.notion.com/v1";
      const query = new URLSearchParams({ page_size: "100" });
      if (cursor) query.set("start_cursor", cursor);
      const response = await fetch(`${base}/blocks/${encodeURIComponent(parent)}/children?${query}`, {
        headers: { Authorization: `Bearer ${token}`, "Notion-Version": "2025-09-03" },
        cache: "no-store",
        signal,
      });
      if (!response.ok) {
        throw new Error(`노션 문서를 읽을 수 없어요 (HTTP ${response.status}). 문서 연결 권한과 연동 키를 확인해 주세요.`);
      }
      const page = await response.json() as { results: NotionBlock[]; has_more: boolean; next_cursor: string | null };
      if (page.has_more && (!page.next_cursor || page.next_cursor === cursor)) throw new Error("노션 문서를 끝까지 읽지 못했어요.");
      for (const block of page.results) {
        if (block.in_trash || block.archived) continue;
        if (!supported.has(block.type)) throw new Error(`지원하지 않는 노션 블록(${block.type})이 있어요.`);
        const content = block[block.type] as BlockContent;
        blocks.push({
          id: block.id,
          type: block.type,
          text: (content.rich_text ?? []).map(({ plain_text, href, annotations }) => ({ plain_text, href, annotations })),
          children: block.has_children ? await childrenOf(block.id) : [],
        });
      }
      cursor = page.has_more ? page.next_cursor : null;
    } while (cursor);
    return blocks;
  }

  const blocks = await childrenOf(id);
  if (!blocks.some((block) => block.type !== "divider" && block.text.some(({ plain_text }) => plain_text.trim()))) {
    throw new Error("노션 문서 본문이 비어 있어요.");
  }
  return blocks;
}

export async function publishLegalSnapshot(terms: LegalBlock[], privacy: LegalBlock[]) {
  const publishedAt = new Date().toISOString();
  const file = snapshotPath();
  const temporary = `${file}.${randomUUID()}.tmp`;
  await mkdir(path.dirname(file), { recursive: true });
  try {
    await writeFile(temporary, JSON.stringify({ publishedAt, terms, privacy } satisfies Snapshot), { flag: "wx" });
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
  return publishedAt;
}
