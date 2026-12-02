"use client";

import type { Basis, CheckItem, CheckStep } from "@scamlens/core";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { EVIDENCE_STYLE, formatCheckedAt, RISK_STYLE } from "./result-styles";

/** Dòng đang mở cửa sổ phụ; `pinned` khi người dùng bấm để giữ. Mỗi lúc chỉ mở một dòng. */
export type ActiveRow = { key: string; pinned: boolean };

type Props = {
  rowKey: string;
  item: CheckItem;
  active: ActiveRow | null;
  setActive: (next: ActiveRow | null | ((prev: ActiveRow | null) => ActiveRow | null)) => void;
  /** Ghi tên nhánh trước nhãn (dùng trong mục "chưa thấy dấu hiệu"). */
  groupTitle?: string;
};

const CLOSE_DELAY_MS = 220;
const POPOVER_WIDTH = 320;
const GAP = 10;
const MARGIN = 8;

const BASIS_LABEL: Record<Basis, { label: string; chip: string }> = {
  machine: { label: "Máy kiểm", chip: EVIDENCE_STYLE.verified.chip },
  knowledge: { label: EVIDENCE_STYLE.knowledge.label, chip: EVIDENCE_STYLE.knowledge.chip },
  ai: { label: EVIDENCE_STYLE.ai.label, chip: EVIDENCE_STYLE.ai.chip },
};

/** Một đối tượng đã kiểm (Link 1, Email…). Di chuột hoặc bấm để xem các bước đã xác minh. */
export function CheckRow({ rowKey, item, active, setActive, groupTitle }: Props) {
  const open = active?.key === rowKey;
  const pinned = open && active.pinned;
  const rowRef = useRef<HTMLLIElement>(null);
  const closeTimer = useRef<number | null>(null);

  const cancelClose = useCallback(() => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);
  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => {
      setActive((prev) => (prev?.key === rowKey && !prev.pinned ? null : prev));
    }, CLOSE_DELAY_MS);
  }, [cancelClose, rowKey, setActive]);
  useEffect(() => cancelClose, [cancelClose]);

  const onEnter = () => {
    cancelClose();
    setActive((prev) => (prev?.pinned ? prev : { key: rowKey, pinned: false }));
  };
  const onClick = () => setActive(pinned ? null : { key: rowKey, pinned: true });

  const dot = RISK_STYLE[item.level].dot;
  return (
    <li ref={rowRef} className="relative" onMouseEnter={onEnter} onMouseLeave={scheduleClose}>
      <button
        type="button"
        onClick={onClick}
        aria-expanded={open}
        className={`flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50 ${open ? "bg-slate-50 ring-1 ring-slate-200" : ""}`}
      >
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-sm">
            <b>
              {groupTitle ? `${groupTitle} · ` : ""}
              {item.label}
            </b>
            {item.subject && <span className="ml-1 break-all text-slate-600">{item.subject}</span>}
          </span>
          <span className="block text-xs leading-relaxed text-slate-600">{item.summary}</span>
        </span>
        <span className="mt-0.5 text-xs text-slate-400" aria-hidden>
          ›
        </span>
      </button>
      {open && (
        <Popover
          anchor={rowRef}
          item={item}
          pinned={pinned}
          onEnter={cancelClose}
          onLeave={scheduleClose}
          onClose={() => setActive(null)}
        />
      )}
    </li>
  );
}

type Placement = { mode: "side"; style: CSSProperties } | { mode: "below" };

/**
 * Vị trí cửa sổ phụ: bên trái khung kết quả nếu đủ chỗ, không thì bên phải, không thì sổ xuống dưới dòng.
 * Chiều cao vừa màn hình, dài thì cuộn bên trong.
 */
function place(row: HTMLElement, popover: HTMLElement | null): Placement {
  const panel = (row.closest("[data-check-panel]") as HTMLElement | null) ?? row;
  const box = panel.getBoundingClientRect();
  const r = row.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(POPOVER_WIDTH, vw - 2 * MARGIN);
  const maxHeight = vh - 2 * MARGIN;
  const height = Math.min(popover?.scrollHeight ?? 0, maxHeight);
  const top = Math.max(MARGIN, Math.min(r.top, vh - MARGIN - height));

  let left: number | null = null;
  if (box.left - GAP - width >= MARGIN) left = box.left - GAP - width;
  else if (box.right + GAP + width <= vw - MARGIN) left = box.right + GAP;
  if (left === null) return { mode: "below" };
  return { mode: "side", style: { position: "fixed", left, top, width, maxHeight } };
}

function Popover({
  anchor,
  item,
  pinned,
  onEnter,
  onLeave,
  onClose,
}: {
  anchor: RefObject<HTMLLIElement | null>;
  item: CheckItem;
  pinned: boolean;
  onEnter: () => void;
  onLeave: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);

  useLayoutEffect(() => {
    const update = () => anchor.current && setPlacement(place(anchor.current, ref.current));
    update();
    // Khung kết quả cuộn hoặc cửa sổ đổi cỡ thì đặt lại.
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [anchor]);

  useEffect(() => {
    if (!pinned) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    // composedPath: trong tiện ích, giao diện nằm trong shadow DOM nên target bị đổi thành phần tử chủ.
    const onDown = (e: MouseEvent) => {
      const path = e.composedPath();
      if (anchor.current && !path.includes(anchor.current)) onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [pinned, onClose, anchor]);

  const below = placement?.mode === "below";
  const style: CSSProperties =
    placement?.mode === "side" ? placement.style : below ? {} : { position: "fixed", visibility: "hidden", width: POPOVER_WIDTH };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={`Các bước đã xác minh: ${item.label}`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      style={style}
      className={`z-[2147483647] overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-3 text-slate-900 shadow-2xl ${below ? "mt-1 max-h-[60vh]" : ""}`}
    >
      <div className="mb-2 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{item.label}</p>
          {item.subject && <p className="text-xs break-all text-slate-600">{item.subject}</p>}
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${RISK_STYLE[item.level].badge}`}>
          {RISK_STYLE[item.level].label}
        </span>
        {pinned && (
          <button type="button" onClick={onClose} aria-label="Đóng" className="text-slate-400 hover:text-slate-700">
            ×
          </button>
        )}
      </div>

      {item.hits.length > 0 && (
        <ul className="mb-2 flex flex-col gap-1">
          {item.hits.map((h) => (
            <li key={`${h.code}-${h.reason}`} className="flex gap-1.5 text-xs leading-relaxed">
              <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${RISK_STYLE[h.level].dot}`} aria-hidden />
              <span>
                <b className="text-slate-500">{h.code}</b> {h.reason}
              </span>
            </li>
          ))}
        </ul>
      )}

      <p className="mb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Các bước đã xác minh</p>
      <ol className="flex flex-col gap-2">
        {item.steps.map((s, i) => (
          <StepView key={`${s.label}-${i}`} step={s} index={i + 1} />
        ))}
      </ol>
    </div>
  );
}

function StepView({ step, index }: { step: CheckStep; index: number }) {
  const basis = BASIS_LABEL[step.basis];
  return (
    <li className={`rounded-lg p-2 text-xs ring-1 ${step.flagged ? "bg-amber-50 ring-amber-200" : "bg-slate-50 ring-slate-200"}`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-semibold">
          {index}. {step.label}
        </span>
        <span className={`rounded px-1.5 py-px text-[10px] font-semibold ring-1 ${basis.chip}`}>{basis.label}</span>
      </div>
      <p className="mt-1 leading-relaxed text-slate-700">{step.result}</p>
      {step.quote && (
        <blockquote className="mt-1 border-l-2 border-red-300 pl-2 text-slate-600 italic">“{step.quote}”</blockquote>
      )}
      {step.source && (
        <p className="mt-1 text-[11px] text-slate-500">
          Nguồn:{" "}
          {step.source.url ? (
            <a href={step.source.url} target="_blank" rel="noopener noreferrer" className="underline">
              {step.source.name}
            </a>
          ) : (
            step.source.name
          )}
          {step.source.checkedAt && ` · ${formatCheckedAt(step.source.checkedAt)}`}
        </p>
      )}
    </li>
  );
}
