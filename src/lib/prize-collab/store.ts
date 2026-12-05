import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { isWon, type CollaborativePrize, type PrizeWorkspace } from "./types";

const dataPath = () => path.resolve(/* turbopackIgnore: true */ process.env.PRIZE_COLLAB_DATA_PATH || ".local-data/prize-collab.json");

function validImage(value: unknown) {
  if (typeof value !== "string" || value.length > 1000) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.host === "kream-phinf.pstatic.net"
      && !url.username && !url.password && !url.hash
      && /^\/[a-z0-9_./-]+\.(png|jpe?g|webp|gif)$/i.test(url.pathname);
  } catch {
    return false;
  }
}

function validWorkspace(value: PrizeWorkspace) {
  if (value?.version !== 1 || value.category !== "포켓몬 팩" || !Array.isArray(value.items) || !value.items.length) return false;
  const ids = new Set<string>();
  for (const item of value.items) {
    if (!item || typeof item.id !== "string" || !/^\d{1,12}$/.test(item.id) || ids.has(item.id)
      || typeof item.name !== "string" || !item.name.trim() || item.name.length > 200 || !validImage(item.image)
      || (item.cost !== null && !isWon(item.cost)) || (item.sale_price !== null && !isWon(item.sale_price))
      || !isWon(item.revision)) return false;
    ids.add(item.id);
  }
  return true;
}

async function readWorkspace(file: string): Promise<PrizeWorkspace> {
  const workspace = JSON.parse(await readFile(file, "utf8")) as PrizeWorkspace;
  if (!validWorkspace(workspace)) throw new Error("Invalid prize workspace");
  return workspace;
}

export function loadPrizeWorkspace() {
  return readWorkspace(dataPath());
}

// The deployment uses one Node server and one persistent volume.
let writes: Promise<unknown> = Promise.resolve();

export function savePrizePrice(id: string, revision: number, sale_price: number | null) {
  const update = writes.then(async () => {
    const file = dataPath();
    const workspace = await readWorkspace(file);
    const index = workspace.items.findIndex((item) => item.id === id);
    if (index < 0) return { status: "missing" } as const;
    const current = workspace.items[index];
    if (current.revision !== revision) return { status: "conflict", item: current } as const;
    if (current.sale_price === sale_price) return { status: "saved", item: current } as const;

    const item: CollaborativePrize = { ...current, sale_price, revision: revision + 1 };
    workspace.items[index] = item;
    const temporary = `${file}.${randomUUID()}.tmp`;
    await mkdir(path.dirname(file), { recursive: true });
    try {
      await writeFile(temporary, JSON.stringify(workspace), { mode: 0o600, flag: "wx" });
      await rename(temporary, file);
    } finally {
      await rm(temporary, { force: true });
    }
    return { status: "saved", item } as const;
  });
  writes = update.catch(() => undefined);
  return update;
}
