"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnalyzeResponseSchema, ApiErrorSchema, type AnalyzeResponse } from "@/lib/api-contract";
import { ResultPanel } from "../result-panel";
import { FloatingWindow } from "./floating-window";
import { readSelection, type Anchor, type SelectionInfo } from "./selection";
import { SelectionDot } from "./selection-dot";

type WindowState = {
  id: number;
  anchor: Anchor;
  text: string;
  status: { kind: "loading" } | { kind: "error"; message: string } | { kind: "done"; response: AnalyzeResponse };
};

type ScamLensApi = {
  /** Mở cửa sổ kiểm tra cho một đoạn văn bản, đặt cạnh `anchor`. */
  analyze: (text: string, anchor: Anchor) => void;
};

const ScamLensContext = createContext<ScamLensApi | null>(null);

export function useScamLens(): ScamLensApi {
  const api = useContext(ScamLensContext);
  if (!api) throw new Error("useScamLens phải dùng bên trong <ScamLensOverlay>.");
  return api;
}

async function requestAnalysis(text: string): Promise<AnalyzeResponse> {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const err = ApiErrorSchema.safeParse(data);
    throw new Error(err.success ? err.data.error : "Máy chủ không phản hồi đúng.");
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

  const analyze = useCallback((text: string, anchor: Anchor) => {
    const id = ++requestId.current;
    setSelection(null);
    setWin({ id, anchor, text, status: { kind: "loading" } });

    requestAnalysis(text)
      .then((response) => {
        setWin((w) => (w && w.id === id ? { ...w, status: { kind: "done", response } } : w));
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : "Có lỗi xảy ra.";
        setWin((w) => (w && w.id === id ? { ...w, status: { kind: "error", message } } : w));
      });
  }, []);

  const close = useCallback(() => {
    requestId.current++;
    setWin(null);
  }, []);

  const api = useMemo<ScamLensApi>(() => ({ analyze }), [analyze]);

  return (
    <ScamLensContext.Provider value={api}>
      {children}

      {selection && (
        <SelectionDot
          x={selection.end.x}
          y={selection.end.y}
          onActivate={() => analyze(selection.text, selection.anchor)}
        />
      )}

      {win && (
        <FloatingWindow
          key={win.id}
          anchor={win.anchor}
          onClose={close}
          badge={
            win.status.kind === "done" && !win.status.response.mock ? null : (
            <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
              AI giả lập
            </span>
            )
          }
        >
          <WindowBody state={win} />
        </FloatingWindow>
      )}
    </ScamLensContext.Provider>
  );
}

function WindowBody({ state }: { state: WindowState }) {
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
    case "error":
      return (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200" role="alert">
          {state.status.message}
        </div>
      );
    case "done":
      return <ResultPanel analyzedText={state.text} response={state.status.response} />;
  }
}
