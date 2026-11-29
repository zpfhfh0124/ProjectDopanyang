"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BRONZE_PER_GOLD, COIN_ICON, CoinAmount } from "@/components/Coins";
import { useGacha } from "@/components/gacha/GachaProvider";

/** 충전 상품 (골드 개수). 1골드 = 10,000원, 부가세 10% 별도 */
const GOLD_OPTIONS = [1, 3, 5, 10, 30, 50, 100, 300, 500];
const VAT = 0.1;

const PAY_METHODS = ["신용·체크카드", "간편결제", "계좌이체", "휴대폰 결제"];

const won = (n: number) => `₩${Math.round(n).toLocaleString("ko-KR")}`;
const priceWithTax = (gold: number) => gold * BRONZE_PER_GOLD * (1 + VAT);

/** 충전 화면: 보유 코인, 충전 금액, 결제 방식, 약관 동의, 합계. 결제는 아직 데모 (확인을 누르면 바로 충전) */
export default function ChargeView() {
  const { state, charge } = useGacha();
  const [gold, setGold] = useState(GOLD_OPTIONS[0]);
  const [method, setMethod] = useState(PAY_METHODS[0]);
  const [agree, setAgree] = useState(false);
  const [agreeRefund, setAgreeRefund] = useState(false);

  const supply = gold * BRONZE_PER_GOLD;
  const tax = supply * VAT;

  return (
    <section className="pb-6">
      <div className="flex h-10 items-center px-2">
        <Link href="/" className="flex items-center gap-1 rounded-lg px-2 py-1 text-[14px] font-semibold text-[var(--text)] active:opacity-60">
          <span aria-hidden className="text-lg leading-none">‹</span> 뒤로
        </Link>
      </div>
      <h1 className="px-4 pt-1 text-lg font-bold text-[var(--text)]">코인 충전</h1>

      <div className="mx-4 mt-3 flex items-center justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5">
        <span className="text-[13px] font-semibold text-[var(--muted)]">보유 코인</span>
        <CoinAmount amount={state.points} size={20} className="text-[16px] font-bold text-[var(--text)]" />
      </div>

      <h2 className="mt-5 px-4 text-[15px] font-bold text-[var(--text)]">충전 금액</h2>
      <div role="radiogroup" aria-label="충전 금액" className="mx-4 mt-2 grid grid-cols-3 gap-2">
        {GOLD_OPTIONS.map((g) => {
          const on = g === gold;
          return (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setGold(g)}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-[12px] border px-1 py-3 active:opacity-70 ${
                on ? "border-[var(--tab-red)] bg-[var(--tab-red)] text-white" : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
              }`}
            >
              {on && <span aria-hidden className="absolute right-2 top-1 text-[12px] font-bold">✓</span>}
              <span className="flex items-center gap-1 text-[17px] font-bold tabular-nums">
                <Image src={COIN_ICON.gold} alt="" width={20} height={20} className="size-5" />
                {g.toLocaleString("ko-KR")}
              </span>
              <span className={`text-[11px] tabular-nums ${on ? "text-white/85" : "text-[var(--muted)]"}`}>(세금 포함 {won(priceWithTax(g))})</span>
            </button>
          );
        })}
      </div>

      <h2 className="mt-5 px-4 text-[15px] font-bold text-[var(--text)]">결제 방식</h2>
      <ul role="radiogroup" aria-label="결제 방식" className="mx-4 mt-2 overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
        {PAY_METHODS.map((m) => {
          const on = m === method;
          return (
            <li key={m} className="border-b border-[var(--border)] last:border-b-0">
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setMethod(m)}
                className="flex w-full items-center justify-between px-3.5 py-3 text-left text-[14px] text-[var(--text)] active:opacity-60"
              >
                {m}
                <span aria-hidden className={`flex size-5 items-center justify-center rounded-full border-2 ${on ? "border-[var(--tab-red)]" : "border-[var(--border)]"}`}>
                  {on && <span className="size-2.5 rounded-full bg-[var(--tab-red)]" />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mx-4 mt-4 rounded-[12px] bg-[var(--surface)] px-3.5 py-3 text-[12px] leading-relaxed text-[var(--muted)]">
        <p className="mb-1 text-[13px] font-bold text-[var(--text)]">환불 안내</p>
        <ul className="list-disc space-y-0.5 pl-4">
          <li>구매 후 7일 이내, 사용하지 않은 코인은 환불할 수 있어요.</li>
          <li>뽑기 등에 이미 사용한 코인과 이벤트로 받은 무료 코인은 환불할 수 없어요.</li>
          <li>구매 후 7일이 지난 미사용 코인은 수수료 10%를 뺀 금액으로 환불돼요.</li>
        </ul>
      </div>

      <label className="mx-4 mt-3 flex items-start gap-2 text-[13px] text-[var(--text)]">
        <input type="checkbox" checked={agreeRefund} onChange={(e) => setAgreeRefund(e.target.checked)} className="mt-0.5 size-4 accent-[var(--tab-red)]" />
        <span>환불 안내를 확인했습니다.</span>
      </label>

      <label className="mx-4 mt-2 flex items-start gap-2 text-[13px] text-[var(--text)]">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-4 accent-[var(--tab-red)]" />
        <span>
          다 읽고 동의합니다.{" "}
          <Link href="/mypage/terms" className="font-semibold text-[var(--tab-red)] underline">이용약관</Link> 및{" "}
          <Link href="/mypage/privacy" className="font-semibold text-[var(--tab-red)] underline">개인정보처리방침</Link>
        </span>
      </label>

      <div className="mx-4 mt-4 flex items-center justify-between gap-3">
        <div>
          <div className="text-[14px] font-bold text-[var(--text)]">
            총(세금 포함) <span className="text-[var(--tab-red)] tabular-nums">{won(supply + tax)}</span>
          </div>
          <div className="text-[12px] text-[var(--muted)] tabular-nums">세금 {won(tax)}</div>
        </div>
        <button
          type="button"
          disabled={!agree || !agreeRefund}
          onClick={() => charge(supply)}
          className="h-11 w-32 shrink-0 rounded-full bg-[var(--tab-red)] text-[15px] font-bold text-white active:opacity-70 disabled:opacity-40"
        >
          확인
        </button>
      </div>
      <p className="mx-4 mt-2 text-[11px] text-[var(--muted)]">데모: 실제 결제 없이 바로 충전돼요.</p>
    </section>
  );
}
