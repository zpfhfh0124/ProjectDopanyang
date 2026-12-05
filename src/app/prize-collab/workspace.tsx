"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { isWon, type CollaborativePrize, type PrizeWorkspace } from "@/lib/prize-collab/types";

const endpoint = "/api/prize-collab";
const json = { "Content-Type": "application/json" };
const won = (value: number | null) => value === null ? "—" : `${value.toLocaleString("ko-KR")}원`;
const button = "rounded-xl px-4 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
const primary = `${button} bg-indigo-700 text-white hover:bg-indigo-800`;
const secondary = `${button} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50`;
const field = "rounded-lg border border-slate-300 bg-white px-3 py-2 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-200";

type Session = { account: string; workspace: PrizeWorkspace };
type SaveResult =
  | { status: "saved" | "conflict"; item: CollaborativePrize }
  | { status: "failed" };

async function readSession(signal?: AbortSignal): Promise<Session | null> {
  const response = await fetch(endpoint, { cache: "no-store", signal });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("협업 저장소를 열 수 없어요. 잠시 뒤 다시 시도해 주세요.");
  return response.json();
}

export default function PrizeCollaboration() {
  const [session, setSession] = useState<Session | null>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const expire = useCallback(() => {
    setSession(null);
    setMessage("로그인이 만료됐어요. 다시 로그인해 주세요.");
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    readSession(controller.signal).then(setSession).catch((error: Error) => {
      if (controller.signal.aborted) return;
      setSession(null);
      setMessage(error.message);
    });
    return () => controller.abort();
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: json,
        body: JSON.stringify({ account: String(form.get("account")).trim(), key: String(form.get("key")).trim() }),
      });
      if (!response.ok) {
        const { error } = await response.json();
        throw new Error(error);
      }
      setSession(await readSession());
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "로그인할 수 없어요.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    const response = await fetch(endpoint, { method: "DELETE", headers: json, body: "{}" });
    if (!response.ok) throw new Error("로그아웃할 수 없어요.");
    setSession(null);
  }

  return (
    <section className="fixed inset-0 z-[100] overflow-y-auto bg-slate-100 text-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
        <header className="mb-7">
          <span className="text-sm font-semibold text-indigo-700">도파냥</span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">경품 설정가 협업</h1>
        </header>
        {session === undefined ? <p role="status">불러오는 중…</p> : session ? (
          <Workspace key={session.account} initial={session} logout={logout} onExpired={expire} />
        ) : (
          <form onSubmit={login} className="max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">초대 계정 로그인</h2>
            <label className="grid gap-1.5 text-sm font-medium">
              계정 ID <input className={field} name="account" autoComplete="username" maxLength={32} required />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              접속 키 <input className={field} name="key" type="password" autoComplete="current-password" required />
            </label>
            {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
            <button className={primary} disabled={busy}>{busy ? "로그인 중…" : "로그인"}</button>
          </form>
        )}
      </div>
    </section>
  );
}

function Workspace({ initial, logout, onExpired }: {
  initial: Session;
  logout: () => Promise<void>;
  onExpired: () => void;
}) {
  const [items, setItems] = useState(initial.workspace.items);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [unresolved, setUnresolved] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const [syncError, setSyncError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let polling = false;
    async function refresh() {
      if (polling || document.hidden) return;
      polling = true;
      try {
        const session = await readSession(controller.signal);
        if (controller.signal.aborted) return;
        if (!session) return onExpired();
        const incoming = new Map(session.workspace.items.map((item) => [item.id, item]));
        setItems((existing) => existing.map((item) => {
          const latest = incoming.get(item.id);
          return latest && latest.revision > item.revision ? latest : item;
        }));
        setSyncError("");
      } catch {
        if (!controller.signal.aborted) setSyncError("공유 목록을 갱신하지 못했어요. 자동으로 다시 시도합니다.");
      } finally {
        polling = false;
      }
    }
    const timer = window.setInterval(refresh, 4000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [onExpired]);

  function markUnresolved(id: string, value: boolean) {
    setUnresolved((existing) => {
      if (existing.has(id) === value) return existing;
      const next = new Set(existing);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function save(id: string, revision: number, sale_price: number | null): Promise<SaveResult> {
    setPending((count) => count + 1);
    try {
      const response = await fetch(endpoint, {
        method: "PATCH", headers: json, body: JSON.stringify({ id, revision, sale_price }),
      });
      if (response.status === 401) onExpired();
      if (!response.ok && response.status !== 409) return { status: "failed" };
      const { item }: { item: CollaborativePrize } = await response.json();
      setItems((existing) => existing.map((row) => row.id === id && row.revision <= item.revision ? item : row));
      return { status: response.ok ? "saved" : "conflict", item };
    } catch {
      return { status: "failed" };
    } finally {
      setPending((count) => count - 1);
    }
  }

  async function download() {
    setDownloading(true);
    setMessage("");
    try {
      const response = await fetch(`${endpoint}/export`, { cache: "no-store" });
      if (response.status === 401) return onExpired();
      if (!response.ok) throw new Error("회신 HTML을 내려받지 못했어요.");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "포켓몬-팩-설정가-회신.html";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setMessage("회신 HTML을 내려받지 못했어요.");
    } finally {
      setDownloading(false);
    }
  }

  const shown = items.filter((item) => unresolved.has(item.id) || item.name.toLowerCase().includes(search.trim().toLowerCase()));
  const priced = items.filter((item) => item.sale_price !== null).length;
  const editing = pending > 0 || unresolved.size > 0;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-xl font-semibold">{initial.workspace.category}</h2>
          <p className="mt-1 text-sm text-slate-600">상품 {items.length}개 · 설정가 입력 {priced}개</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 text-sm text-slate-600">{initial.account}</span>
          <button type="button" className={secondary} disabled={editing}
            onClick={() => void logout().catch(() => setMessage("로그아웃할 수 없어요."))}>로그아웃</button>
          <button type="button" className={primary} disabled={editing || downloading}
            onClick={() => void download()}>회신용 HTML 내려받기</button>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <input type="search" aria-label="상품명 검색" placeholder="상품명 검색" className={field}
          value={search} onChange={(event) => setSearch(event.target.value)} />
        <p role="status" className="text-sm text-slate-600">
          {pending ? "설정가 저장 중…" : syncError || message || "입력 후 다른 칸으로 이동하거나 Enter를 누르면 저장됩니다."}
        </p>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[525px] border-collapse text-sm">
          <thead className="bg-slate-50 text-left text-slate-700">
            <tr>
              <th scope="col" className="px-4 py-3">사진</th>
              <th scope="col" className="w-full px-4 py-3">상품명</th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 text-right">원가</th>
              <th scope="col" className="whitespace-nowrap px-4 py-3">설정가 (원)</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((item) => <PriceRow key={item.id} item={item} save={save} markUnresolved={markUnresolved} />)}
            {!shown.length && <tr><td colSpan={4} className="p-6 text-center text-slate-600">검색 결과가 없어요.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

function PriceRow({ item, save, markUnresolved }: {
  item: CollaborativePrize;
  save: (id: string, revision: number, salePrice: number | null) => Promise<SaveResult>;
  markUnresolved: (id: string, value: boolean) => void;
}) {
  const [draft, setDraft] = useState<{ value: string; revision: number } | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "invalid" | "failed" | "conflict">("idle");

  function discard() {
    setDraft(null);
    setStatus("idle");
    markUnresolved(item.id, false);
  }

  async function commit(retry = false) {
    if (!draft || status === "saving" || (!retry && (status === "conflict" || status === "failed"))) return;
    const value = draft.value.trim();
    const price = value === "" ? null : Number(value);
    if (price !== null && (!/^\d+$/.test(value) || !isWon(price))) {
      setStatus("invalid");
      return;
    }
    if (price === item.sale_price) return discard();
    setStatus("saving");
    const result = await save(item.id, retry ? item.revision : draft.revision, price);
    if (result.status === "saved") discard();
    else setStatus(result.status);
  }

  return (
    <tr className="border-t border-slate-200">
      <td className="px-4 py-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- KREAM image URLs are shared with the desktop manager. */}
        <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-14 max-w-none object-contain" />
      </td>
      <th scope="row" className="px-4 py-2 text-left font-medium">
        <a className="text-indigo-700 hover:underline" href={`https://kream.co.kr/products/${item.id}`} target="_blank" rel="noreferrer">{item.name}</a>
      </th>
      <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums">{won(item.cost)}</td>
      <td className="px-4 py-2">
        <form onSubmit={(event) => { event.preventDefault(); void commit(); }}>
          <input type="text" inputMode="numeric" aria-label={`${item.name} 설정가`} aria-invalid={status === "invalid"}
            placeholder="미입력" className={`${field} w-32 text-right tabular-nums`} value={draft?.value ?? item.sale_price?.toString() ?? ""}
            disabled={status === "saving"} onBlur={() => void commit()}
            onChange={(event) => {
              setDraft({ value: event.target.value, revision: draft?.revision ?? item.revision });
              if (status === "invalid") setStatus("idle");
              markUnresolved(item.id, true);
            }} />
        </form>
        {status === "invalid" && <p role="alert" className="mt-1 text-xs text-red-700">0 이상의 정수를 입력하세요.</p>}
        {(status === "conflict" || status === "failed" || status === "invalid") && (
          <div className="mt-1 text-xs">
            {status !== "invalid" && <p role="alert" className="text-red-700">
              {status === "conflict" ? `다른 사람이 ${won(item.sale_price)}으로 수정했어요.` : "저장하지 못했어요."}
            </p>}
            <div className="mt-1 flex gap-2 whitespace-nowrap">
              {status !== "invalid" && <button onClick={() => void commit(true)} className="font-semibold text-indigo-700">내 값 저장</button>}
              <button onClick={discard} className="text-slate-600">취소</button>
            </div>
          </div>
        )}
      </td>
    </tr>
  );
}
