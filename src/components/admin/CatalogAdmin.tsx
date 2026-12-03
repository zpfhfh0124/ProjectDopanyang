"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CoinAmount } from "@/components/Coins";
import { useGacha } from "@/components/gacha/GachaProvider";
import { packGrades, type Pack } from "@/data/packs";
import { packState } from "@/lib/gacha/engine";
import { exportCatalog, parseCatalog, resetCatalog, saveCatalog, useCatalog } from "@/lib/catalog/store";
import { SmallButton } from "./fields";
import PackEditor, { newPack } from "./PackEditor";

const num = (n: number) => n.toLocaleString("ko-KR");

/** 상품 관리: 팩 목록, 새로 만들기·수정·복제·삭제·순서, JSON 내보내기/불러오기 */
export default function CatalogAdmin() {
  const packs = useCatalog();
  const { state, notify, restockPack } = useGacha();
  /** 수정 중인 팩. isNew면 저장할 때 목록 끝에 붙는다 */
  const [editing, setEditing] = useState<{ pack: Pack; isNew: boolean } | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const nextId = () => Math.max(0, ...packs.map((p) => p.id)) + 1;

  const commit = (list: Pack[], msg: string) => {
    const err = saveCatalog(list);
    notify(err ?? msg);
    return !err;
  };

  if (editing) {
    return (
      <PackEditor
        initial={editing.pack}
        isNew={editing.isNew}
        onCancel={() => setEditing(null)}
        onSave={(pack) => {
          const old = packs.find((p) => p.id === pack.id);
          const list = editing.isNew ? [...packs, pack] : packs.map((p) => (p.id === pack.id ? pack : p));
          if (!commit(list, editing.isNew ? `'${pack.name}' 팩을 만들었어요` : `'${pack.name}' 팩을 저장했어요`)) return;
          // 수량·확률이 바뀌면 남은 수량을 새 설정으로 다시 채운다
          const sameStock = old && JSON.stringify([old.total, old.stock, old.odds]) === JSON.stringify([pack.total, pack.stock, pack.odds]);
          if (!sameStock) restockPack(pack);
          setEditing(null);
        }}
      />
    );
  }

  const move = (i: number, d: -1 | 1) => {
    const list = [...packs];
    [list[i], list[i + d]] = [list[i + d], list[i]];
    commit(list, "순서를 바꿨어요");
  };

  const isEnded = (p: Pack) => packState(state, p).left <= 0;
  const active = packs.filter((p) => !isEnded(p));
  const ended = packs.filter(isEnded);

  const reopen = (p: Pack) => {
    if (!window.confirm(`'${p.name}' 팩을 처음 수량(${num(p.total)}장)으로 채워서 다시 개시할까요?`)) return;
    restockPack(p);
    notify(`'${p.name}' 팩을 다시 개시했어요`);
  };

  const row = (p: Pack, endedRow: boolean) => {
    const i = packs.indexOf(p);
    return (
      <li
        key={p.id}
        className={`rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-2.5 ${p.hidden && !endedRow ? "opacity-60" : ""}`}
      >
        <div className="flex gap-2.5">
          <div className="relative h-[60px] w-[75px] shrink-0 overflow-hidden rounded-lg" style={{ background: p.themeColor }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 올린 그림(data URL)도 그대로 보여 준다 */}
            {p.art && <img src={p.art} alt="" className={`absolute inset-0 size-full object-cover ${endedRow ? "grayscale" : ""}`} />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[var(--muted)]">#{p.id} · {p.category}</span>
              {endedRow && <span className="rounded bg-[#fde2e1] px-1 text-[10.5px] font-semibold text-[var(--tab-red)]">모두 팔림</span>}
              {p.hidden && <span className="rounded bg-[var(--border)] px-1 text-[10.5px] font-semibold text-[var(--muted)]">판매 중지</span>}
            </div>
            <div className="truncate text-[14.5px] font-bold text-[var(--text)]">{p.name}</div>
            <div className="flex flex-wrap items-center gap-x-2 text-[12px] text-[var(--muted)]">
              <CoinAmount amount={p.price} size={12} />
              <span>· {endedRow ? `0 / ${num(p.total)}장` : `${num(packState(state, p).left)} / ${num(p.total)}장`}</span>
              <span>· {packGrades(p).length}등까지</span>
              <span>· {p.stock ? "재고" : "확률"} 방식</span>
            </div>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap justify-end gap-1.5">
          {!endedRow && (
            <>
              <SmallButton ariaLabel="위로" disabled={i === 0} onClick={() => move(i, -1)}>
                ↑
              </SmallButton>
              <SmallButton ariaLabel="아래로" disabled={i === packs.length - 1} onClick={() => move(i, 1)}>
                ↓
              </SmallButton>
              <SmallButton
                onClick={() => commit(packs.map((x) => (x.id === p.id ? { ...x, hidden: !x.hidden } : x)), p.hidden ? "다시 판매해요" : "판매를 멈췄어요")}
              >
                {p.hidden ? "판매 재개" : "판매 중지"}
              </SmallButton>
            </>
          )}
          <SmallButton onClick={() => setEditing({ pack: { ...structuredClone(p), id: nextId(), name: `${p.name} (복사본)` }, isNew: true })}>
            복제
          </SmallButton>
          <SmallButton
            tone="danger"
            onClick={() => {
              if (!window.confirm(`'${p.name}' 팩을 지울까요? 이미 뽑은 카드는 보관함에 그대로 남아요.`)) return;
              if (commit(packs.filter((x) => x.id !== p.id), "팩을 지웠어요")) restockPack(p);
            }}
          >
            삭제
          </SmallButton>
          <SmallButton tone={endedRow ? "plain" : "primary"} onClick={() => setEditing({ pack: structuredClone(p), isNew: false })}>
            수정
          </SmallButton>
          {endedRow && (
            <SmallButton tone="primary" onClick={() => reopen(p)}>
              다시 개시
            </SmallButton>
          )}
        </div>
      </li>
    );
  };

  return (
    <section className="flex flex-col gap-3 px-4 pb-8 pt-1">
      <div className="flex items-center gap-2">
        <Link href="/mypage" className="rounded-lg px-1 text-lg leading-none text-[var(--text)]" aria-label="마이페이지로">
          ‹
        </Link>
        <h1 className="text-lg font-bold text-[var(--text)]">상품 관리</h1>
        <span className="ml-auto rounded-full bg-[#fff1d6] px-2 py-0.5 text-[11px] font-semibold text-[#8a5a00]">운영자</span>
      </div>

      <p className="rounded-xl border border-[#f1dc9c] bg-[#fff8e1] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#5b4a14]">
        여기서 고친 팩은 <b>이 브라우저에만</b> 저장돼요. 다른 기기로 옮기거나 백업하려면 JSON 파일로 내보내고 불러오세요. 수량이나 확률을
        바꾸면 그 팩의 남은 수량이 처음으로 돌아가요.
      </p>

      <div className="flex flex-wrap gap-1.5">
        <SmallButton tone="primary" onClick={() => setEditing({ pack: newPack(nextId()), isNew: true })}>
          + 새 팩
        </SmallButton>
        <SmallButton
          onClick={() => {
            const blob = new Blob([exportCatalog(packs)], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `dopanyang-packs-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(a.href);
          }}
        >
          JSON 내보내기
        </SmallButton>
        <SmallButton onClick={() => fileRef.current?.click()}>JSON 불러오기</SmallButton>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            let data: unknown;
            try {
              data = JSON.parse(await f.text());
            } catch {
              return setImportErrors(["JSON 파일이 아니거나 내용이 깨졌어요."]);
            }
            const res = parseCatalog(data);
            if (!res.ok) return setImportErrors(res.errors);
            if (!window.confirm(`팩 ${res.packs.length}개로 지금 목록을 바꿀까요? 모든 팩의 남은 수량이 처음으로 돌아가요.`)) return;
            setImportErrors([]);
            if (commit(res.packs, `팩 ${res.packs.length}개를 불러왔어요`)) res.packs.forEach(restockPack);
          }}
        />
        <SmallButton
          tone="danger"
          onClick={() => {
            if (!window.confirm("관리자 화면에서 고친 내용을 모두 지우고 기본 팩 목록으로 되돌릴까요?")) return;
            resetCatalog();
            packs.forEach(restockPack);
            notify("기본 팩 목록으로 되돌렸어요");
          }}
        >
          기본 목록으로
        </SmallButton>
      </div>

      {importErrors.length > 0 && (
        <div className="rounded-xl border border-[#f3c2c0] bg-[#fff1f0] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#9b1c16]">
          <div className="mb-0.5 font-bold">불러오지 못했어요</div>
          <ul>
            {importErrors.slice(0, 8).map((e, i) => (
              <li key={i}>· {e}</li>
            ))}
            {importErrors.length > 8 && <li>· 그 밖에 {importErrors.length - 8}개</li>}
          </ul>
        </div>
      )}

      <ul className="flex flex-col gap-2">
        {active.map((p) => row(p, false))}
        {active.length === 0 && (
          <li className="rounded-[12px] border border-dashed border-[var(--border)] py-10 text-center text-[13px] text-[var(--muted)]">
            판매 중인 팩이 없어요. &apos;+ 새 팩&apos;으로 만들어 보세요.
          </li>
        )}
      </ul>

      {/* 다 팔린 팩: 홈 목록에서 빠지고 여기로 온다. 다시 개시하면 처음 수량으로 채워져 목록에 돌아간다 */}
      <div className="mt-3 flex items-baseline gap-2">
        <h2 className="text-[15px] font-bold text-[var(--text)]">종료된 팩</h2>
        <span className="text-[12px] text-[var(--muted)]">{ended.length}개 · 모두 팔려서 목록에서 빠진 팩</span>
      </div>
      <ul className="flex flex-col gap-2">
        {ended.map((p) => row(p, true))}
        {ended.length === 0 && (
          <li className="rounded-[12px] border border-dashed border-[var(--border)] py-6 text-center text-[12.5px] text-[var(--muted)]">
            종료된 팩이 없어요.
          </li>
        )}
      </ul>
    </section>
  );
}
