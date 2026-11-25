"use client";

import type { Evidence, LinkTarget, PaymentQr } from "@scamlens/core";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ApiErrorSchema, StreamEventSchema, type AnalyzeResponse } from "@/lib/api-contract";
import { readLines } from "@/lib/read-lines";
import { PaymentQrPanel } from "../payment-qr-panel";
import { EvidenceList, ResultPanel } from "../result-panel";
import { FloatingWindow } from "./floating-window";
import { readSelection, type Anchor, type SelectionInfo } from "./selection";
import { SelectionDot } from "./selection-dot";

type WindowState = {
  id: number;
  anchor: Anchor;
  text: string;
  links: LinkTarget[];
  status:
    | { kind: "loading"; evidence: Evidence[] }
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

async function requestAnalysis(
  text: string,
  links: LinkTarget[],
  onPartial: (evidence: Evidence[]) => void,
): Promise<AnalyzeResponse> {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, links }),
  });
  if (!res.ok || !res.body) {
    const err = ApiErrorSchema.safeParse(await res.json().catch(() => null));
    if (!err.success) throw new Error("Máy chủ không phản hồi đúng.");
    if (err.data.code === "session_limit") throw new SessionLimitError(err.data.error);
    throw new Error(err.data.error);
  }

  let response: AnalyzeResponse | null = null;
  let failure: string | null = null;
  await readLines(res.body, (line) => {
    const event = StreamEventSchema.parse(JSON.parse(line));
    if (event.type === "partial") onPartial(event.evidence);
    else if (event.type === "result") response = event.response;
    else failure = event.error;
  }).catch(() => {
    failure ??= "Kết quả trả về bị gián đoạn hoặc không đúng định dạng.";
  });
  if (!response || failure) throw new Error(failure ?? "Chưa nhận được kết quả, vui lòng thử lại.");
  return response;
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
    setWin({ id, anchor, text, links, status: { kind: "loading", evidence: [] } });

    const onPartial = (evidence: Evidence[]) =>
      setWin((w) => (w && w.id === id ? { ...w, status: { kind: "loading", evidence } } : w));

    requestAnalysis(text, links, onPartial)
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
          <p className="text-sm text-slate-500">
            {state.status.evidence.length > 0 ? "Đã có kết quả kiểm tra bước đầu, đang phân tích tiếp…" : "Đang kiểm tra…"}
          </p>
          {state.status.evidence.length > 0 && <EvidenceList evidence={state.status.evidence} />}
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
