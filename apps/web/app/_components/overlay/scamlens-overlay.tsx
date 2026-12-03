"use client";

import { buildImageText, classifyQr, describeQr, type LinkTarget, type PaymentQr, type QrContent } from "@scamlens/core";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MAX_TEXT_LENGTH, MIN_TEXT_LENGTH } from "@/lib/api-contract";
import { toUploadDataUrl } from "@/lib/image";
import { apiFetch, canCaptureScreen, captureScreenFrame, decodeQrImage } from "@/lib/platform";
import { requestAnalysis, requestImageReading, SessionLimitError, type AnalyzeOptions } from "@/lib/requests";
import { ChatPresenceContext, type ChatImageReceiver } from "./chat-presence";
import { CropOverlay } from "./crop-overlay";
import { FloatingWindow } from "./floating-window";
import { readSelection, type Anchor, type SelectionInfo } from "./selection";
import { SelectionDot } from "./selection-dot";
import { WindowBody, type WindowStatus } from "./window-body";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

type WindowState = { id: number; anchor: Anchor; status: WindowStatus };

type ScamLensApi = {
  /** Mở cửa sổ kiểm tra cho một đoạn văn bản, đặt cạnh `anchor`. */
  analyze: (text: string, anchor: Anchor, links?: LinkTarget[], skippedLinks?: number) => void;
  /** Mở cửa sổ kiểm tra ảnh tải từ máy: đọc QR trên máy, rồi xin đồng ý trước khi gửi ảnh. */
  checkImage: (image: Blob, anchor: Anchor) => void;
  /** Chụp màn hình rồi khoanh vùng cần kiểm tra. */
  startCapture: () => void;
};

const ScamLensContext = createContext<ScamLensApi | null>(null);

export function useScamLens(): ScamLensApi {
  const api = useContext(ScamLensContext);
  if (!api) throw new Error("useScamLens phải dùng bên trong <ScamLensOverlay>.");
  return api;
}

/** Ảnh tải từ máy không thuộc trang đang mở nên không gửi tên miền trang. */
function analyzeOptions(fromCapture: boolean, payment: PaymentQr | null): AnalyzeOptions {
  return {
    sendPageHost: fromCapture,
    qrAccount: payment ? { bankBin: payment.bankBin, accountNumber: payment.accountNumber } : undefined,
  };
}

/** Vị trí mặc định của cửa sổ khi không gắn với phần tử nào trên trang. */
function topCenterAnchor(): Anchor {
  const x = Math.max(16, window.innerWidth / 2 - 190);
  return { top: 72, bottom: 72, left: x, right: x };
}

/**
 * Lớp phủ của MoSafeMe: theo dõi bôi đen trên cả trang, hiện chấm nhỏ,
 * bấm chấm thì mở cửa sổ nổi; Alt+A để chụp vùng. Tiện ích trình duyệt sẽ dùng lại khối này.
 */
export function ScamLensOverlay({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<SelectionInfo | null>(null);
  const [win, setWin] = useState<WindowState | null>(null);
  const [frame, setFrame] = useState<string | null>(null);
  const requestId = useRef(0);
  const capturing = useRef(false);
  /** Đang mở khung chat: đoạn bôi đen và ảnh chụp gắn vào câu hỏi, không mở cửa sổ mới. */
  const [chatVisible, setChatVisible] = useState(false);
  const chatReceiver = useRef<ChatImageReceiver | null>(null);
  /** Tạm giấu cửa sổ trong lúc chụp để nó không lọt vào ảnh; nội dung vẫn giữ nguyên. */
  const [windowHidden, setWindowHidden] = useState(false);

  const registerChat = useCallback((receiver: ChatImageReceiver | null) => {
    chatReceiver.current = receiver;
    setChatVisible(receiver !== null);
  }, []);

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

  /** Mở cửa sổ mới, bỏ kết quả của các yêu cầu trước. Trả về mã để cập nhật đúng cửa sổ. */
  const openWindow = useCallback((anchor: Anchor, status: WindowStatus) => {
    const id = ++requestId.current;
    setSelection(null);
    setWin({ id, anchor, status });
    return id;
  }, []);

  const update = useCallback((id: number, status: WindowStatus) => {
    setWin((w) => (w && w.id === id && requestId.current === id ? { ...w, status } : w));
  }, []);

  const fail = useCallback(
    (id: number, err: unknown, retry: () => void) => {
      const message = err instanceof Error ? err.message : "Có lỗi xảy ra.";
      update(id, { kind: "error", message, sessionLimit: err instanceof SessionLimitError, retry });
    },
    [update],
  );

  /** Phân tích văn bản trong cửa sổ `id`; `image` khác null khi văn bản đến từ ảnh. */
  const runAnalysis = useCallback(
    async (
      id: number,
      text: string,
      links: LinkTarget[],
      image: { payment: PaymentQr | null; textUnread?: boolean } | null,
      skippedLinks = 0,
      options: AnalyzeOptions = { sendPageHost: true },
    ) => {
      const response = await requestAnalysis(
        text,
        links,
        (evidence) => update(id, { kind: "loading", label: "Đang kiểm tra…", evidence }),
        options,
      );
      update(id, { kind: "done", response, text, image, skippedLinks });
    },
    [update],
  );

  const analyze = useCallback(
    function start(text: string, anchor: Anchor, links: LinkTarget[] = [], skippedLinks = 0) {
      const id = openWindow(anchor, { kind: "loading", label: "Đang kiểm tra…", evidence: [] });
      runAnalysis(id, text, links, null, skippedLinks).catch((err: unknown) =>
        fail(id, err, () => start(text, anchor, links, skippedLinks)),
      );
    },
    [openWindow, runAnalysis, fail],
  );

  /**
   * Người dùng đã đồng ý: AI chép chữ trong ảnh, ghép với QR rồi phân tích như văn bản.
   * AI không đọc được chữ mà ảnh có QR thì vẫn kiểm QR. Ảnh chụp vùng mới gửi kèm trang đang xem.
   */
  const sendImage = useCallback(
    async function send(preview: string, qr: QrContent | null, anchor: Anchor, fromCapture: boolean) {
      const id = openWindow(anchor, { kind: "loading", label: "Đang đọc chữ trong ảnh…", evidence: [] });
      const payment = qr?.kind === "payment" ? qr.payment : null;
      const options = analyzeOptions(fromCapture, payment);
      try {
        let textUnread = false;
        const read = await requestImageReading(preview).catch((err: unknown) => {
          if (!qr) throw err;
          textUnread = true;
          return { text: "" };
        });
        const text = buildImageText(read.text, qr, MAX_TEXT_LENGTH);
        // Người dùng đã đóng cửa sổ thì không phân tích tiếp, tránh tốn lượt.
        if (requestId.current !== id) return;
        if (text.length < MIN_TEXT_LENGTH) throw new Error("Không thấy chữ hay mã QR nào trong ảnh.");
        const label = textUnread ? "Chưa đọc được chữ trong ảnh, đang kiểm tra mã QR…" : "Đã đọc xong chữ, đang kiểm tra…";
        update(id, { kind: "loading", label, evidence: [] });
        await runAnalysis(id, text, [], { payment, textUnread }, 0, options);
      } catch (err) {
        fail(id, err, () => void send(preview, qr, anchor, fromCapture));
      }
    },
    [openWindow, update, runAnalysis, fail],
  );

  /** Chỉ kiểm mã QR, không gửi ảnh. */
  const checkQrOnly = useCallback(
    function start(qr: QrContent, anchor: Anchor, fromCapture: boolean) {
      const id = openWindow(anchor, { kind: "loading", label: "Đang kiểm tra mã QR…", evidence: [] });
      const payment = qr.kind === "payment" ? qr.payment : null;
      runAnalysis(id, describeQr(qr).slice(0, MAX_TEXT_LENGTH), [], null, 0, analyzeOptions(fromCapture, payment)).catch(
        (err: unknown) => fail(id, err, () => start(qr, anchor, fromCapture)),
      );
    },
    [openWindow, runAnalysis, fail],
  );

  const checkImage = useCallback(
    async (image: Blob, anchor: Anchor, fromCapture = false) => {
      const id = openWindow(anchor, { kind: "loading", label: "Đang mở ảnh…", evidence: [] });
      const retry = () => void 0;
      try {
        if (image.size > MAX_FILE_BYTES) throw new Error("Ảnh lớn quá 10 MB.");
        const [raw, preview] = await Promise.all([decodeQrImage(image), toUploadDataUrl(image)]);
        const qr = raw ? classifyQr(raw) : null;
        update(id, {
          kind: "consent",
          preview,
          qr,
          onSend: () => void sendImage(preview, qr, anchor, fromCapture),
          onCheckLinkOnly: () => qr && checkQrOnly(qr, anchor, fromCapture),
        });
      } catch (err) {
        const unreadable = err instanceof DOMException;
        fail(id, unreadable ? new Error("Không mở được ảnh này.") : err, retry);
      }
    },
    [openWindow, update, fail, sendImage, checkQrOnly],
  );

  const close = useCallback(() => {
    requestId.current++;
    setWin(null);
  }, []);

  const startCapture = useCallback(async () => {
    if (capturing.current) return;
    const chat = chatReceiver.current;
    /** Đang chat thì báo lỗi ngay trong khung chat, không thay cửa sổ. */
    const report = (message: string) => {
      if (chat) return chat.onError(message);
      openWindow(topCenterAnchor(), { kind: "error", message, sessionLimit: false, retry: () => void 0 });
    };
    if (!canCaptureScreen()) {
      return report("Trình duyệt này không chụp màn hình được. Hãy chụp bằng máy rồi tải ảnh lên.");
    }
    capturing.current = true;
    if (chat) setWindowHidden(true);
    else close();
    setSelection(null);
    try {
      // Cờ `capturing` giữ nguyên tới khi khung chụp đóng, để bấm lại Alt + A không chụp đè lên chính khung chụp.
      setFrame(await captureScreenFrame());
    } catch (err) {
      capturing.current = false;
      setWindowHidden(false);
      // Người dùng bấm "Huỷ" ở hộp thoại xin phép thì im lặng.
      if (!(err instanceof DOMException && err.name === "NotAllowedError")) {
        report("Chưa chụp được màn hình. Hãy thử lại hoặc tải ảnh lên.");
      }
    }
  }, [openWindow, close]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.code !== "KeyA") return;
      e.preventDefault();
      void startCapture();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [startCapture]);

  /** Xoá bộ đếm của phiên rồi làm lại đúng việc đang dở. */
  const restartSession = useCallback(async (retry: () => void) => {
    const res = await apiFetch("/api/session", { method: "DELETE" }).catch(() => null);
    if (res?.ok) retry();
  }, []);

  const cancelCrop = useCallback(() => {
    capturing.current = false;
    setFrame(null);
    setWindowHidden(false);
  }, []);

  const finishCrop = (image: Blob) => {
    cancelCrop();
    if (chatReceiver.current) chatReceiver.current.onImage(image);
    else void checkImage(image, topCenterAnchor(), true);
  };

  const api = useMemo<ScamLensApi>(
    () => ({
      analyze,
      checkImage: (image, anchor) => void checkImage(image, anchor),
      startCapture: () => void startCapture(),
    }),
    [analyze, checkImage, startCapture],
  );

  return (
    <ScamLensContext.Provider value={api}>
      {children}

      {selection && !frame && !chatVisible && (
        <SelectionDot
          x={selection.end.x}
          y={selection.end.y}
          onActivate={() => analyze(selection.text, selection.anchor, selection.links, selection.skippedLinks)}
        />
      )}

      {win && (
        <div key={win.id} className={windowHidden || frame ? "hidden" : "contents"}>
          <FloatingWindow anchor={win.anchor} onClose={close}>
            <ChatPresenceContext.Provider value={registerChat}>
              <WindowBody status={win.status} onRestartSession={(retry) => void restartSession(retry)} />
            </ChatPresenceContext.Provider>
          </FloatingWindow>
        </div>
      )}

      {frame && (
        <CropOverlay
          frame={frame}
          confirmLabel={chatVisible ? "Gắn vào chat" : "Kiểm tra"}
          onCancel={cancelCrop}
          onCrop={finishCrop}
        />
      )}
    </ScamLensContext.Provider>
  );
}
