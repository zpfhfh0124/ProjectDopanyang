"use client";

import { useState, type ReactNode } from "react";
import { GRADE_STYLE } from "@/components/gacha/PrizeCard";
import { CATEGORIES, FILTER_TAGS, GRADES, type Grade, type LineupCard, type Pack } from "@/data/packs";
import { validatePack } from "@/lib/catalog/store";
import NotionPicker from "./NotionPicker";
import { CoinInput, Field, ImagePicker, NumField, SmallButton, inputCls } from "./fields";

/** 가격으로 자동으로 붙는 태그라 직접 고르지 않는다 */
const AUTO_TAGS = ["10실버 이하", "10골드 이상"];
const PICK_TAGS = FILTER_TAGS.filter((t) => !AUTO_TAGS.includes(t));

const GRADE_COLOR_NAME: Record<Grade, string> = { S: "무지개", A: "분홍", B: "파랑", C: "회색", D: "회색(옅음)" };

type Row = { grade: Grade; count: number; odds: number; value: number; cards: LineupCard[] };
type Mode = "stock" | "odds";

/** 새 팩 기본값: 재고 방식, 2단계 */
export function newPack(id: number): Pack {
  return {
    id,
    category: CATEGORIES[1] ?? "기타",
    name: "",
    price: 1000,
    total: 100,
    themeColor: "#2f5bff",
    art: "/packs/pack1.svg",
    stock: { S: 10, A: 90 },
    value: { S: 5000, A: 500 },
    tags: ["신규"],
  };
}

function toRows(p: Pack): Row[] {
  return GRADES.filter((g) => p.value[g] !== undefined).map((g) => ({
    grade: g,
    count: p.stock?.[g] ?? 0,
    odds: p.odds?.[g] ?? 0,
    value: p.value[g] ?? 0,
    cards: p.lineup?.[g] ?? [],
  }));
}

/** 팩 하나 수정 화면 */
export default function PackEditor({
  initial,
  isNew,
  onSave,
  onCancel,
}: {
  initial: Pack;
  isNew: boolean;
  onSave: (pack: Pack) => void;
  onCancel: () => void;
}) {
  const [base, setBase] = useState<Pack>(initial);
  const [mode, setMode] = useState<Mode>(initial.odds && !initial.stock ? "odds" : "stock");
  const [rows, setRows] = useState<Row[]>(() => toRows(initial));
  const [notes, setNotes] = useState((initial.notes ?? []).join("\n"));
  const [errors, setErrors] = useState<string[]>([]);
  /** 노션 고르기 창을 연 등수 (rows 의 순서) */
  const [picking, setPicking] = useState<number | null>(null);

  const set = <K extends keyof Pack>(k: K, v: Pack[K]) => setBase((b) => ({ ...b, [k]: v }));
  const setRow = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const stockSum = rows.reduce((s, r) => s + r.count, 0);
  const oddsSum = rows.reduce((s, r) => s + r.odds, 0);
  const total = mode === "stock" ? stockSum : base.total;

  const build = (): Pack => {
    const pick = (f: (r: Row) => number) => Object.fromEntries(rows.map((r) => [r.grade, f(r)]));
    const lineup = Object.fromEntries(
      rows.filter((r) => r.cards.some((c) => c.name.trim())).map((r) => [r.grade, r.cards.filter((c) => c.name.trim())]),
    );
    const p: Pack = {
      ...base,
      name: base.name.trim(),
      total,
      value: pick((r) => r.value),
      stock: mode === "stock" ? pick((r) => r.count) : undefined,
      odds: mode === "odds" ? pick((r) => r.odds) : undefined,
      lineup: Object.keys(lineup).length ? lineup : undefined,
      notes: notes.split("\n").map((n) => n.trim()).filter(Boolean),
    };
    if (!p.notes?.length) delete p.notes;
    if (!p.hidden) delete p.hidden;
    for (const k of ["stock", "odds", "lineup"] as const) if (p[k] === undefined) delete p[k];
    return p;
  };

  const save = () => {
    const pack = build();
    const errs = validatePack(pack);
    if (rows.length !== new Set(rows.map((r) => r.grade)).size) errs.push("같은 등급 색을 두 등수에 쓸 수 없어요.");
    setErrors(errs);
    if (errs.length === 0) onSave(pack);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const unused = GRADES.filter((g) => !rows.some((r) => r.grade === g));

  return (
    <section className="flex flex-col gap-4 px-4 pb-[100px] pt-1">
      <div className="flex items-center gap-2">
        <button type="button" onClick={onCancel} className="rounded-lg px-1 text-lg leading-none text-[var(--text)]" aria-label="목록으로">
          ‹
        </button>
        <h1 className="text-lg font-bold text-[var(--text)]">{isNew ? "새 팩 만들기" : "팩 수정"}</h1>
        <span className="ml-auto text-[12px] text-[var(--muted)]">#{base.id}</span>
      </div>

      {errors.length > 0 && (
        <div className="rounded-xl border border-[#f3c2c0] bg-[#fff1f0] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#9b1c16]">
          <div className="mb-0.5 font-bold">고쳐야 저장할 수 있어요</div>
          <ul>
            {errors.map((e) => (
              <li key={e}>· {e}</li>
            ))}
          </ul>
        </div>
      )}

      <Card title="기본 정보">
        <Field label="팩 이름">
          <input className={inputCls} value={base.name} maxLength={30} placeholder="예: 오리지널 팩" onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="카테고리">
          <select className={inputCls} value={base.category} onChange={(e) => set("category", e.target.value)}>
            {[...new Set([...CATEGORIES.slice(1), base.category])].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="1회 가격" hint="골드·실버·브론즈로 입력해요. 1골드 = 100실버 = 10,000브론즈">
          <CoinInput value={base.price} onChange={(n) => set("price", n)} />
        </Field>
        <label className="flex items-center gap-2 text-[13px] text-[var(--text)]">
          <input type="checkbox" checked={!!base.hidden} onChange={(e) => set("hidden", e.target.checked)} />
          판매 중지 (목록에서 숨김)
        </label>
      </Card>

      <Card title="팩 그림">
        <div className="relative aspect-[1402/1122] w-full overflow-hidden rounded-lg" style={{ background: base.themeColor }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 올린 그림(data URL) 미리보기 */}
          {base.art && <img src={base.art} alt="" className="absolute inset-0 size-full object-cover" />}
        </div>
        <Field label="그림" hint="public 폴더 안 경로(예: /packs/pack1.svg)를 쓰거나 파일을 올려요. 올린 그림은 줄여서 이 브라우저에 저장돼요.">
          <ImagePicker value={base.art} onChange={(v) => set("art", v)} maxSize={1000} placeholder="/packs/pack1.svg" />
        </Field>
        <Field label="배경색" hint="그림이 뜨기 전에 보이는 색">
          <input type="color" className="h-9 w-16 rounded-lg border border-[var(--border)]" value={base.themeColor} onChange={(e) => set("themeColor", e.target.value)} />
        </Field>
      </Card>

      <Card title="태그">
        <div className="flex flex-wrap gap-1.5">
          {PICK_TAGS.map((t) => {
            const on = base.tags.includes(t);
            return (
              <button
                key={t}
                type="button"
                onClick={() => set("tags", on ? base.tags.filter((x) => x !== t) : [...base.tags, t])}
                className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold ${
                  on ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--border)] text-[var(--muted)]"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
        <p className="text-[11.5px] text-[var(--muted)]">&apos;10실버 이하&apos;, &apos;10골드 이상&apos;은 가격을 보고 자동으로 붙어요.</p>
      </Card>

      <Card title="뽑기 방식과 수량">
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              ["stock", "재고 방식", "등수별 수량을 정하고, 남은 카드 중에서 뽑아요. 확률은 수량으로 자동 계산돼요."],
              ["odds", "확률 방식", "등수별 확률을 정하고, 매번 같은 확률로 뽑아요."],
            ] as const
          ).map(([m, label, desc]) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-lg border p-2.5 text-left ${mode === m ? "border-[var(--accent)] bg-[#eef2ff]" : "border-[var(--border)]"}`}
            >
              <div className="text-[13px] font-bold text-[var(--text)]">{label}</div>
              <div className="mt-0.5 text-[11px] leading-snug text-[var(--muted)]">{desc}</div>
            </button>
          ))}
        </div>
        {mode === "stock" ? (
          <div className="text-[13px] text-[var(--text)]">
            전체 수량 <b className="tabular-nums">{stockSum.toLocaleString("ko-KR")}장</b>
            <span className="text-[var(--muted)]"> (등수별 수량의 합)</span>
          </div>
        ) : (
          <Field label="전체 수량 (판매할 횟수)">
            <NumField value={base.total} onChange={(n) => set("total", n)} />
          </Field>
        )}
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-bold text-[var(--text)]">등수별 경품</h2>
        {mode === "odds" && (
          <span className={`text-[12px] tabular-nums ${Math.abs(oddsSum - 100) > 0.001 ? "font-bold text-[var(--tab-red)]" : "text-[var(--muted)]"}`}>
            확률 합 {+oddsSum.toFixed(3)}%
          </span>
        )}
      </div>

      {rows.map((r, i) => (
        <Card
          key={r.grade}
          title={
            <span className="flex items-center gap-2">
              <span className="size-4 rounded-full" style={{ background: GRADE_STYLE[r.grade] }} />
              {i + 1}등
            </span>
          }
          action={
            <SmallButton tone="danger" disabled={rows.length <= 1} onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>
              등수 빼기
            </SmallButton>
          }
        >
          <div className="grid grid-cols-2 gap-2">
            {mode === "stock" ? (
              <Field label="수량" hint={`확률 ${stockSum > 0 ? ((r.count / stockSum) * 100).toFixed(2) : "0.00"}%`}>
                <NumField value={r.count} onChange={(n) => setRow(i, { count: n })} />
              </Field>
            ) : (
              <Field label="확률 (%)">
                <NumField decimal value={r.odds} onChange={(n) => setRow(i, { odds: n })} />
              </Field>
            )}
            <Field label="카드 색" hint="등수 순서도 이 색 순서를 따라요">
              <select
                className={inputCls}
                value={r.grade}
                onChange={(e) => setRows((rs) => sortRows(rs.map((x, j) => (j === i ? { ...x, grade: e.target.value as Grade } : x))))}
              >
                {[r.grade, ...unused].sort((a, b) => GRADES.indexOf(a) - GRADES.indexOf(b)).map((g) => (
                  <option key={g} value={g}>
                    {GRADE_COLOR_NAME[g]}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="코인 전환가 (한 장)">
            <CoinInput value={r.value} onChange={(n) => setRow(i, { value: n })} />
          </Field>

          <div className="flex flex-col gap-1.5">
            <div className="text-[12.5px] font-semibold text-[var(--text)]">
              카드 목록 <span className="font-normal text-[var(--muted)]">(상세 화면에 보여요. 비우면 임시 카드)</span>
            </div>
            {r.cards.map((c, k) => (
              <div key={k} className="flex flex-col gap-1 rounded-lg bg-[var(--bg)] p-2">
                <div className="flex gap-1.5">
                  <input
                    className={`${inputCls} min-w-0 flex-1`}
                    placeholder="카드 이름"
                    value={c.name}
                    onChange={(e) => setRow(i, { cards: r.cards.map((x, m) => (m === k ? { ...x, name: e.target.value } : x)) })}
                  />
                  <SmallButton ariaLabel="카드 빼기" onClick={() => setRow(i, { cards: r.cards.filter((_, m) => m !== k) })}>
                    빼기
                  </SmallButton>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="relative aspect-[5/7] w-9 shrink-0 overflow-hidden rounded" style={{ background: GRADE_STYLE[r.grade] }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- 미리보기 */}
                    {c.image && <img src={c.image} alt="" className="absolute inset-0 size-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <ImagePicker
                      value={c.image ?? ""}
                      maxSize={480}
                      placeholder="카드 그림 (없어도 돼요)"
                      onChange={(v) => setRow(i, { cards: r.cards.map((x, m) => (m === k ? { ...x, image: v || undefined } : x)) })}
                    />
                  </div>
                </div>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-1.5">
              <SmallButton onClick={() => setRow(i, { cards: [...r.cards, { name: "" }] })}>+ 카드 직접 추가</SmallButton>
              <SmallButton onClick={() => setPicking(i)}>노션에서 고르기</SmallButton>
            </div>
          </div>
        </Card>
      ))}

      <SmallButton
        disabled={unused.length === 0}
        onClick={() =>
          setRows((rs) => sortRows([...rs, { grade: unused.find((g) => GRADES.indexOf(g) > GRADES.indexOf(rs[rs.length - 1]?.grade ?? "S")) ?? unused[0], count: 0, odds: 0, value: 0, cards: [] }]))
        }
      >
        + 등수 추가 {unused.length === 0 && "(최대 5등)"}
      </SmallButton>

      <Card title="이 팩 안내">
        <Field label="안내 문구" hint="한 줄에 하나씩. 상세 화면 '이 팩 안내'에 나와요.">
          <textarea className={`${inputCls} h-24 py-2`} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </Card>

      {picking !== null && rows[picking] && (
        <NotionPicker
          rank={picking + 1}
          existing={rows[picking].cards}
          usedElsewhere={
            new Map(
              rows.flatMap((r, j) => (j === picking ? [] : r.cards.map((c) => [c.notionId ?? c.name, j + 1] as [string, number]))),
            )
          }
          stockMode={mode === "stock"}
          onClose={() => setPicking(null)}
          onAdd={(cards, addStock) => {
            const r = rows[picking];
            setRow(picking, { cards: [...r.cards.filter((c) => c.name.trim()), ...cards], count: r.count + addStock });
            setPicking(null);
          }}
        />
      )}

      {/* 저장·취소: 하단 메뉴 바로 위에 고정 */}
      <div className="fixed inset-x-0 bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-[480px] gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <button type="button" onClick={onCancel} className="h-11 flex-1 rounded-lg border border-[var(--border)] text-[14px] font-bold text-[var(--text)]">
          취소
        </button>
        <button type="button" onClick={save} className="h-11 flex-[2] rounded-lg bg-[var(--accent)] text-[14px] font-bold text-white">
          저장
        </button>
      </div>
    </section>
  );
}

/** 등수 순서는 등급 색 순서(S→D)를 따른다 */
const sortRows = (rs: Row[]) => [...rs].sort((a, b) => GRADES.indexOf(a.grade) - GRADES.indexOf(b.grade));

function Card({ title, action, children }: { title: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-[14px] font-bold text-[var(--text)]">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}
