"use client";

import { useState, type ReactNode } from "react";
import { BRONZE_PER_GOLD, BRONZE_PER_SILVER, COIN_ICON, splitCoins, wonText } from "@/components/Coins";

export const inputCls =
  "h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[14px] text-[var(--text)] outline-none focus:border-[var(--accent)]";

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[12.5px] font-semibold text-[var(--text)]">{label}</span>
      {children}
      {hint && <span className="text-[11.5px] leading-snug text-[var(--muted)]">{hint}</span>}
    </label>
  );
}

/** 숫자 입력. 입력 중인 글자("0." 같은)를 그대로 두고, 숫자가 되면 onChange */
export function NumField({
  value,
  onChange,
  decimal = false,
  className = "",
  ariaLabel,
}: {
  value: number;
  onChange: (n: number) => void;
  decimal?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const [text, setText] = useState(String(value));
  const [last, setLast] = useState(value);
  // 바깥에서 값이 바뀌면 입력칸도 따라간다
  if (value !== last) {
    setLast(value);
    if (Number(text) !== value) setText(String(value));
  }
  return (
    <input
      inputMode={decimal ? "decimal" : "numeric"}
      aria-label={ariaLabel}
      className={`${inputCls} text-right tabular-nums ${className}`}
      value={text}
      onChange={(e) => {
        const t = e.target.value.replace(decimal ? /[^0-9.]/g : /[^0-9]/g, "");
        setText(t);
        const n = t === "" ? 0 : Number(t);
        if (Number.isFinite(n)) {
          setLast(n);
          onChange(n);
        }
      }}
    />
  );
}

/** 금·은·동 세 칸으로 금액 입력. 값은 원(=브론즈) 하나의 숫자 */
export function CoinInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const p = splitCoins(value);
  const set = (gold: number, silver: number, bronze: number) =>
    onChange(gold * BRONZE_PER_GOLD + Math.min(99, silver) * BRONZE_PER_SILVER + Math.min(99, bronze));
  return (
    <div className="flex flex-col gap-1">
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            ["gold", p.gold, (n: number) => set(n, p.silver, p.bronze)],
            ["silver", p.silver, (n: number) => set(p.gold, n, p.bronze)],
            ["bronze", p.bronze, (n: number) => set(p.gold, p.silver, n)],
          ] as const
        ).map(([k, v, on]) => (
          <div key={k} className="relative">
            <NumField value={v} onChange={on} className="pr-7" ariaLabel={k === "gold" ? "골드" : k === "silver" ? "실버" : "브론즈"} />
            {/* eslint-disable-next-line @next/next/no-img-element -- 작은 아이콘 */}
            <img src={COIN_ICON[k]} alt="" className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2" />
          </div>
        ))}
      </div>
      <span className="text-[11.5px] text-[var(--muted)]">= {wonText(value)} (부가세 포함)</span>
    </div>
  );
}

/** 그림 파일을 줄여서 data URL로. 브라우저 저장 공간을 아끼려고 긴 변을 maxSize로 맞춘다. */
export function fileToDataUrl(file: File, maxSize: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      // 투명 배경이 있는 png는 png로, 나머지는 jpg로
      resolve(file.type === "image/png" ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("그림을 읽을 수 없어요"));
    };
    img.src = url;
  });
}

/** 그림 고르기: public 경로를 쓰거나 파일을 올린다 */
export function ImagePicker({
  value,
  onChange,
  maxSize,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  maxSize: number;
  placeholder: string;
}) {
  const isData = value.startsWith("data:");
  return (
    <div className="flex items-center gap-1.5">
      <input
        className={`${inputCls} min-w-0 flex-1`}
        placeholder={placeholder}
        value={isData ? "(올린 그림)" : value}
        readOnly={isData}
        onChange={(e) => onChange(e.target.value.trim())}
      />
      <label className="flex h-9 shrink-0 cursor-pointer items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12.5px] font-semibold text-[var(--text)]">
        파일
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) onChange(await fileToDataUrl(f, maxSize));
          }}
        />
      </label>
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="h-9 shrink-0 rounded-lg px-1.5 text-[12.5px] text-[var(--muted)]"
          aria-label="그림 지우기"
        >
          ✕
        </button>
      )}
    </div>
  );
}

export function SmallButton({
  children,
  onClick,
  tone = "plain",
  disabled,
  ariaLabel,
}: {
  children: ReactNode;
  onClick: () => void;
  tone?: "plain" | "primary" | "danger";
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const tones = {
    plain: "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]",
    primary: "bg-[var(--accent)] text-white",
    danger: "border border-[#f3c2c0] bg-[var(--surface)] text-[var(--tab-red)]",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`h-8 shrink-0 rounded-lg px-2.5 text-[12.5px] font-semibold active:brightness-95 disabled:opacity-35 ${tones[tone]}`}
    >
      {children}
    </button>
  );
}
