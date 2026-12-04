"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useGacha } from "@/components/gacha/GachaProvider";
import { DEFAULT_NICKNAME, NICKNAME_MAX, tierOf } from "@/lib/gacha/engine";

const TIER_COLOR: Record<string, string> = {
  Beginner: "#7d869c",
  Bronze: "#b8733a",
  Silver: "#8f9bb3",
  Gold: "#e0a100",
  Platinum: "#5b7cfa",
};

const DEMO_USER_ID_KEY = "dopanyang.demo-user-id";

function PencilIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden>
      <path d="M13.5 3.5l3 3L7 16H4v-3z" />
      <path d="M11.5 5.5l3 3" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-[var(--muted)]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M6 3.5L10.5 8 6 12.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 마이페이지: 프로필, 회원 등급, 이벤트 배너, 메뉴 목록 */
export default function MyPage() {
  const { state, notify, resetAll, setNickname } = useGacha();
  const nickname = state.nickname ?? DEFAULT_NICKNAME;
  const [userId, setUserId] = useState<string | null>(null);
  const referralDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    try {
      let id = localStorage.getItem(DEMO_USER_ID_KEY);
      if (!id) {
        const bytes = crypto.getRandomValues(new Uint8Array(6));
        id = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
        localStorage.setItem(DEMO_USER_ID_KEY, id);
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장값은 마운트 이후에 읽는다.
      setUserId(id);
    } catch {
      // 저장소가 차단된 환경에서는 ID를 표시하지 않는다.
    }
  }, []);

  /** 닉네임 고치는 중이면 입력값, 아니면 null */
  const [draft, setDraft] = useState<string | null>(null);
  const saveNickname = () => {
    if (draft === null) return;
    if (draft.trim()) setNickname(draft);
    else notify("닉네임을 입력해 주세요.");
    if (draft.trim()) setDraft(null);
  };
  const tier = tierOf(state.totalPulls);
  const soon = (name: string) => () => notify(`${name}은(는) 준비 중이에요.`);


  return (
    <section className="flex flex-col gap-3 px-4 pb-6 pt-1">
      <h1 className="text-lg font-bold text-[var(--text)]">마이페이지</h1>

      {/* 프로필 */}
      <div className="flex items-center gap-3">
        <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-[var(--border)] bg-[var(--surface)]">
          <Image src="/branding/logo.png" alt="" fill sizes="48px" className="object-cover" />
        </div>
        <div className="min-w-0 flex-1">
          {draft === null ? (
            <div className="flex items-center gap-1">
              <span className="truncate text-[15px] font-bold text-[var(--text)]">{nickname}</span>
              <button
                type="button"
                onClick={() => setDraft(nickname)}
                aria-label="닉네임 수정"
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-[var(--muted)] active:bg-[var(--border)]"
              >
                <PencilIcon />
              </button>
            </div>
          ) : (
            <form
              className="flex items-center gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                saveNickname();
              }}
            >
              <input
                autoFocus
                value={draft}
                maxLength={NICKNAME_MAX}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setDraft(null)}
                aria-label="닉네임"
                placeholder={`최대 ${NICKNAME_MAX}자`}
                className="h-8 min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[14px] font-semibold text-[var(--text)] outline-none focus:border-[var(--accent)]"
              />
              <button type="submit" className="h-8 shrink-0 rounded-lg bg-[var(--accent)] px-3 text-[12.5px] font-bold text-white">
                저장
              </button>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="h-8 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[12.5px] font-semibold text-[var(--text)]"
              >
                취소
              </button>
            </form>
          )}
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <button type="button" onClick={soon("프로필 보기")} className="flex items-center text-[12.5px] text-[var(--muted)]">
              프로필 보기 <Chevron />
            </button>
            {userId && <span className="ml-auto whitespace-nowrap text-[11.5px] text-[var(--muted)]">ID {userId}</span>}
          </div>
        </div>
      </div>

      {/* 회원 등급 */}
      <button
        type="button"
        onClick={soon("등급 혜택")}
        className="flex items-center gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-left"
      >
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-[13px] font-black text-white"
          style={{ background: TIER_COLOR[tier.name] }}
          aria-hidden
        >
          {tier.name[0]}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11.5px] text-[var(--muted)]">회원 등급</span>
          <span className="block text-[15px] font-bold text-[var(--text)]">{tier.name}</span>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
            <span
              className="block h-full rounded-full"
              style={{ width: `${Math.round(tier.progress * 100)}%`, background: TIER_COLOR[tier.name] }}
            />
          </span>
          <span className="mt-1 block text-[11.5px] text-[var(--muted)]">
            {tier.next ? `${tier.next}까지 뽑기 ${tier.remaining.toLocaleString("ko-KR")}회 남았어요` : "가장 높은 등급이에요"}
          </span>
        </span>
        <Chevron />
      </button>

      {/* 이벤트 배너 */}
      <button
        type="button"
        onClick={soon("이벤트")}
        className="relative flex h-20 items-center overflow-hidden rounded-[12px] bg-gradient-to-r from-[#ff5f6d] to-[#ffc371] px-4 text-left text-white"
      >
        <span className="relative z-10">
          <span className="block text-[11.5px] font-semibold opacity-90">EVENT</span>
          <span className="block text-[16px] font-extrabold">첫 충전하면 보너스 코인!</span>
        </span>
        <span aria-hidden className="absolute -right-4 -top-6 text-[88px] font-black leading-none text-white/20">
          %
        </span>
      </button>

      {/* 메뉴 */}
      <ul className="overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
        <MenuRow href="/prizes" label="당첨 내역" hint={`보관 카드 ${state.prizes.filter((p) => !p.ship).length}장 · 누적 뽑기 ${state.totalPulls.toLocaleString("ko-KR")}회`} />
        <MenuRow onClick={soon("쿠폰")} label="쿠폰" hint="0장" />
        <MenuRow onClick={soon("배송지 주소 설정")} label="배송지 주소 설정" hint="실물 카드를 받을 주소" />
        <MenuRow onClick={soon("계정 설정")} label="계정 설정" />
        <MenuRow href="/mypage/settings" label="뽑기 설정" />
      </ul>

      {/* 문의와 약관 */}
      <ul className="overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
        <MenuRow onClick={() => referralDialog.current?.showModal()} label="추천인 코드" />
        <MenuRow href="/mypage/contact" label="문의하기" />
        <MenuRow href="/mypage/terms" label="이용약관" />
        <MenuRow href="/mypage/privacy" label="개인정보처리방침" />
        <MenuRow href="/mypage/business" label="사업자 정보" />
      </ul>

      <dialog
        ref={referralDialog}
        aria-labelledby="referral-title"
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center text-[var(--text)] shadow-lg backdrop:bg-black/50"
      >
        <h2 id="referral-title" className="text-base font-bold">나의 추천인 코드</h2>
        <p className="mt-3 rounded-lg bg-[var(--border)] p-3 text-sm font-semibold">
          {userId ? <code className="select-all">{userId.slice(0, 6)}</code> : "추천인 코드를 불러올 수 없어요."}
        </p>
        <form method="dialog" className="mt-4">
          <button autoFocus className="w-full rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white">닫기</button>
        </form>
      </dialog>

      <button
        type="button"
        onClick={() => {
          if (window.confirm("데모 데이터(코인, 보관 카드, 재고)를 모두 처음으로 돌릴까요?")) {
            resetAll();
            notify("데모 데이터를 처음으로 돌렸어요.");
          }
        }}
        className="self-center text-[12px] text-[var(--muted)] underline underline-offset-2"
      >
        데모 데이터 초기화
      </button>
    </section>
  );
}

function MenuRow({ label, hint, href, onClick }: { label: string; hint?: ReactNode; href?: string; onClick?: () => void }) {
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-[var(--text)]">{label}</span>
        {hint && <span className="block truncate text-[11.5px] text-[var(--muted)]">{hint}</span>}
      </span>
      <Chevron />
    </>
  );
  const cls = "flex w-full items-center gap-2 px-3.5 py-3 text-left";
  return (
    <li className="border-b border-[var(--border)] last:border-b-0">
      {href ? (
        <Link href={href} className={cls}>
          {inner}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={cls}>
          {inner}
        </button>
      )}
    </li>
  );
}
