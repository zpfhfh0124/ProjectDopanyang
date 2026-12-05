import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const cookieName = "dopanyang_prize_session";
export const lifetime = 8 * 60 * 60;
const accountPattern = /^[a-z0-9_-]{1,32}$/;
const digestPattern = /^[a-f0-9]{64}$/;
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

function configuration(secret: string | undefined, rawAccounts: string | undefined) {
  if (!secret || !digestPattern.test(secret)) return null;
  try {
    const accounts: unknown = JSON.parse(rawAccounts || "{}");
    if (!accounts || typeof accounts !== "object" || Array.isArray(accounts)) return null;
    const credentials = new Map(Object.entries(accounts).filter(
      ([id, digest]) => accountPattern.test(id) && typeof digest === "string" && digestPattern.test(digest),
    ));
    return credentials.size ? { secret, credentials } : null;
  } catch {
    return null;
  }
}

const matches = (left: string, right: string) =>
  digestPattern.test(left) && timingSafeEqual(Buffer.from(left, "hex"), Buffer.from(right, "hex"));

function sign(secret: string, account: string, expires: string, credential: string) {
  return createHmac("sha256", Buffer.from(secret, "hex"))
    .update(`${account}.${expires}.${credential}`).digest("hex");
}

export function createPrizeSession(account: unknown, key: unknown, secret?: string, accounts?: string) {
  const config = configuration(secret, accounts);
  if (!config) return { status: "unconfigured" } as const;
  if (typeof account !== "string" || typeof key !== "string" || !accountPattern.test(account) || !digestPattern.test(key)) {
    return { status: "invalid" } as const;
  }
  const credential = config.credentials.get(account) ?? "0".repeat(64);
  if (!matches(hash(key), credential) || !config.credentials.has(account)) return { status: "invalid" } as const;
  const expires = String(Math.floor(Date.now() / 1000) + lifetime);
  const signature = sign(config.secret, account, expires, credential);
  return { status: "ok", value: account + "." + expires + "." + signature } as const;
}

export function readPrizeSession(cookie: string, secret?: string, accounts?: string) {
  const config = configuration(secret, accounts);
  if (!config || cookie.length > 120) return null;
  const [account, expires, signature, extra] = cookie.split(".");
  if (extra !== undefined || !accountPattern.test(account) || !/^\d{10}$/.test(expires) || !signature) return null;
  const credential = config.credentials.get(account);
  if (!credential || Number(expires) <= Math.floor(Date.now() / 1000)) return null;
  return matches(signature, sign(config.secret, account, expires, credential)) ? account : null;
}


