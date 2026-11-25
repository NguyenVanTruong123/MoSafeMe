"use client";

import type { LinkTarget, PaymentQr } from "@scamlens/core";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnalyzeResponseSchema, ApiErrorSchema, type AnalyzeResponse } from "@/lib/api-contract";
import { PaymentQrPanel } from "../payment-qr-panel";
import { ResultPanel } from "../result-panel";
import { FloatingWindow } from "./floating-window";
import { readSelection, type Anchor, type SelectionInfo } from "./selection";
import { SelectionDot } from "./selection-dot";

type WindowState = {
  id: number;
  anchor: Anchor;
  text: string;
  links: LinkTarget[];
  status:
    | { kind: "loading" }
    | { kind: "payment"; payment: PaymentQr }
    | { kind: "error"; message: string; sessionLimit: boolean }
    | { kind: "done"; response: AnalyzeResponse };
};

class SessionLimitError extends Error {}

type ScamLensApi = {
  /** Mở cửa sổ kiểm tra cho một đoạn văn bản, đặt cạnh `anchor`. */
  analyze: (text: string, anchor: Anchor, links?: LinkTarget[]) => void;
  /** Mở cửa sổ hiển thị thông tin mã chuyển tiền, không gọi máy chủ. */
  showPayment: (payment: PaymentQr, anchor: Anchor) => void;
};

const ScamLensContext = createContext<ScamLensApi | null>(null);

export function useScamLens(): ScamLensApi {
  const api = useContext(ScamLensContext);
  if (!api) throw new Error("useScamLens phải dùng bên trong <ScamLensOverlay>.");
  return api;
}

async function requestAnalysis(text: string, links: LinkTarget[]): Promise<AnalyzeResponse> {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, links }),
  });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const err = ApiErrorSchema.safeParse(data);
    if (!err.success) throw new Error("Máy chủ không phản hồi đúng.");
    if (err.data.code === "session_limit") throw new SessionLimitError(err.data.error);
    throw new Error(err.data.error);
  }
  const parsed = AnalyzeResponseSchema.safeParse(data);
  if (!parsed.success) throw new Error("Kết quả trả về không đúng định dạng.");
  return parsed.data;
}

/**
 * Lớp phủ của ScamLens VN: theo dõi bôi đen trên cả trang, hiện chấm nhỏ,
 * bấm chấm thì mở cửa sổ nổi. Tiện ích trình duyệt sẽ dùng lại đúng khối này.
 */
export function ScamLensOverlay({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<SelectionInfo | null>(null);
  const [win, setWin] = useState<WindowState | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    // Chỉ cập nhật khi thả chuột/phím để chấm không chạy theo lúc đang kéo.
    const onUp = () => window.setTimeout(() => setSelection(readSelection()), 0);
    const onSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) setSelection(null);
    };
    const hide = () => setSelection(null);

    document.addEventListener("mouseup", onUp);
    document.addEventListener("keyup", onUp);
    document.addEventListener("touchend", onUp);
    document.addEventListener("selectionchange", onSelectionChange);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("keyup", onUp);
      document.removeEventListener("touchend", onUp);
      document.removeEventListener("selectionchange", onSelectionChange);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, []);

  const analyze = useCallback((text: string, anchor: Anchor, links: LinkTarget[] = []) => {
    const id = ++requestId.current;
    setSelection(null);
    setWin({ id, anchor, text, links, status: { kind: "loading" } });

    requestAnalysis(text, links)
      .then((response) => {
        setWin((w) => (w && w.id === id ? { ...w, status: { kind: "done", response } } : w));
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : "Có lỗi xảy ra.";
        const sessionLimit = err instanceof SessionLimitError;
        setWin((w) => (w && w.id === id ? { ...w, status: { kind: "error", message, sessionLimit } } : w));
      });
  }, []);

  /** Xoá bộ đếm của phiên rồi kiểm tra lại đúng đoạn đang xem. */
  const restartSession = useCallback(
    async ({ text, anchor, links }: WindowState) => {
      const res = await fetch("/api/session", { method: "DELETE" }).catch(() => null);
      if (res?.ok) analyze(text, anchor, links);
    },
    [analyze],
  );

  const close = useCallback(() => {
    requestId.current++;
    setWin(null);
  }, []);

  const showPayment = useCallback((payment: PaymentQr, anchor: Anchor) => {
    const id = ++requestId.current;
    setSelection(null);
    setWin({ id, anchor, text: "", links: [], status: { kind: "payment", payment } });
  }, []);

  const api = useMemo<ScamLensApi>(() => ({ analyze, showPayment }), [analyze, showPayment]);

  return (
    <ScamLensContext.Provider value={api}>
      {children}

      {selection && (
        <SelectionDot
          x={selection.end.x}
          y={selection.end.y}
          onActivate={() => analyze(selection.text, selection.anchor, selection.links)}
        />
      )}

      {win && (
        <FloatingWindow
          key={win.id}
          anchor={win.anchor}
          onClose={close}
        >
          <WindowBody state={win} onRestartSession={() => void restartSession(win)} />
        </FloatingWindow>
      )}
    </ScamLensContext.Provider>
  );
}

function WindowBody({ state, onRestartSession }: { state: WindowState; onRestartSession: () => void }) {
  switch (state.status.kind) {
    case "loading":
      return (
        <div className="flex flex-col gap-3" role="status">
          <div className="h-6 w-32 animate-pulse rounded-full bg-slate-200" />
          <div className="h-2 w-full animate-pulse rounded-full bg-slate-100" />
          <div className="h-16 w-full animate-pulse rounded-lg bg-slate-100" />
          <p className="text-sm text-slate-500">Đang kiểm tra…</p>
        </div>
      );
    case "payment":
      return <PaymentQrPanel payment={state.status.payment} />;
    case "error":
      return (
        <div className="flex flex-col gap-3">
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200" role="alert">
            {state.status.message}
          </div>
          {state.status.sessionLimit && (
            <button
              type="button"
              onClick={onRestartSession}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Bắt đầu phiên mới
            </button>
          )}
        </div>
      );
    case "done":
      return <ResultPanel analyzedText={state.text} response={state.status.response} />;
  }
}
