import { cookies } from "next/headers";
import { cookieName, createPrizeSession, lifetime, readPrizeSession } from "./auth";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/api/prize-collab",
};

export async function loginPrizeWorkspace(account: unknown, key: unknown) {
  const result = createPrizeSession(account, key, process.env.PRIZE_COLLAB_SESSION_SECRET, process.env.PRIZE_COLLAB_ACCOUNTS);
  if (result.status === "ok") {
    (await cookies()).set(cookieName, result.value, { ...cookieOptions, maxAge: lifetime });
  }
  return result.status;
}

export async function prizeWorkspaceAccount() {
  const cookie = (await cookies()).get(cookieName)?.value ?? "";
  return readPrizeSession(cookie, process.env.PRIZE_COLLAB_SESSION_SECRET, process.env.PRIZE_COLLAB_ACCOUNTS);
}

export async function logoutPrizeWorkspace() {
  (await cookies()).set(cookieName, "", { ...cookieOptions, maxAge: 0 });
}
