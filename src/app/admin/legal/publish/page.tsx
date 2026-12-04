"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export default function LegalPublishPage() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [publishedAt, setPublishedAt] = useState("");

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const secret = String(new FormData(form).get("publishKey") ?? "");
    setPending(true);
    setError("");
    setPublishedAt("");
    try {
      const response = await fetch("/api/admin/notion-legal", {
        method: "POST",
        headers: { "X-Legal-Publish-Secret": encodeURIComponent(secret) },
      });
      const result = await response.json();
      if (!response.ok || typeof result.publishedAt !== "string") {
        setError(result.error ?? "게시하지 못했어요. 잠시 후 다시 시도해 주세요.");
        return;
      }
      setPublishedAt(result.publishedAt);
    } catch {
      setError("게시 결과를 확인하지 못했어요. 앱의 문서를 먼저 확인해 주세요.");
    } finally {
      form.reset();
      setPending(false);
    }
  }

  return (
    <section className="mx-4 my-4 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--text)]">
      <h1 className="text-lg font-bold">약관·개인정보처리방침 게시</h1>
      <p>노션의 최신 이용약관과 개인정보처리방침을 앱에 함께 공개합니다.</p>
      <form method="post" onSubmit={publish} className="space-y-3">
        <label className="block space-y-1">
          <span className="block font-semibold">게시 키</span>
          <input name="publishKey" type="password" required disabled={pending} autoComplete="off"
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2" />
        </label>
        <button type="submit" disabled={pending}
          className="rounded-lg bg-[var(--tab-red)] px-4 py-2 font-semibold text-white disabled:opacity-60">
          {pending ? "게시 중…" : "두 문서 게시"}
        </button>
      </form>
      <div role="status" aria-live="polite">
        {error && <p>{error}</p>}
        {publishedAt && <p>두 문서를 게시했어요.</p>}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/mypage/terms" prefetch={false} className="underline">앱 이용약관</Link>
        <Link href="/mypage/privacy" prefetch={false} className="underline">앱 개인정보처리방침</Link>
      </div>
    </section>
  );
}
