import type { ApiRequest, ToBackground, ToContent } from "./protocol";

/** Giao diện cổng tối thiểu phía content script để gửi yêu cầu qua background. */
export type TransportPort = {
  postMessage(message: ToBackground): void;
  disconnect(): void;
  onMessage: { addListener(fn: (message: ToContent) => void): void };
  onDisconnect: { addListener(fn: () => void): void };
};

const NULL_BODY_STATUSES = new Set([204, 205, 304]);

function createAbortError(): DOMException {
  return new DOMException("Yêu cầu đã bị huỷ.", "AbortError");
}

function extractMethod(raw: string | undefined): "POST" | "DELETE" {
  const normalized = (raw ?? "POST").toUpperCase();
  if (normalized === "POST" || normalized === "DELETE") {
    return normalized;
  }
  throw new TypeError("Chỉ hỗ trợ phương thức POST hoặc DELETE.");
}

function normalizeHeaders(raw: HeadersInit | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!raw) {
    return result;
  }
  if (raw instanceof Headers) {
    raw.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (Array.isArray(entry) && entry.length >= 2) {
        const key = entry[0];
        const value = entry[1];
        if (typeof key === "string" && typeof value === "string") {
          result[key] = value;
        }
      }
    }
    return result;
  }
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") {
      result[key] = value;
    }
  }
  return result;
}

function extractBody(raw: BodyInit | null | undefined): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  if (typeof raw === "string") {
    return raw;
  }
  throw new TypeError("Chỉ hỗ trợ phần thân yêu cầu dạng chuỗi.");
}

/**
 * Thực hiện yêu cầu tương thích `fetch` thông qua `chrome.runtime` port,
 * trả về `Response` có phần thân `ReadableStream<Uint8Array>` khi nhận `head`.
 */
export function portFetch(
  connect: () => TransportPort,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  if (init.signal?.aborted) {
    return Promise.reject(createAbortError());
  }

  let request: ApiRequest;
  try {
    request = {
      path,
      method: extractMethod(init.method),
      headers: normalizeHeaders(init.headers),
      body: extractBody(init.body),
    };
  } catch (err) {
    return Promise.reject(err);
  }

  return new Promise<Response>((resolve, reject) => {
    let port: TransportPort;
    try {
      port = connect();
    } catch (err) {
      reject(err);
      return;
    }

    const encoder = new TextEncoder();
    let settledHead = false;
    let disconnected = false;
    let streamClosedOrErrored = false;
    let streamController: ReadableStreamDefaultController<Uint8Array> | null = null;

    const cleanupPort = (): void => {
      if (init.signal) {
        init.signal.removeEventListener("abort", onAbort);
      }
      if (!disconnected) {
        disconnected = true;
        try {
          port.disconnect();
        } catch {
          // Bỏ qua lỗi khi port đã ngắt kết nối trước đó.
        }
      }
    };

    const failWith = (error: unknown): void => {
      if (!settledHead) {
        settledHead = true;
        reject(error);
      } else if (!streamClosedOrErrored && streamController !== null) {
        streamClosedOrErrored = true;
        try {
          streamController.error(error);
        } catch {
          // Stream có thể đã đóng hoặc bị huỷ trước đó.
        }
        streamController = null;
      }
      cleanupPort();
    };

    const onAbort = (): void => {
      failWith(createAbortError());
    };

    if (init.signal) {
      init.signal.addEventListener("abort", onAbort, { once: true });
    }

    port.onDisconnect.addListener(() => {
      if (disconnected) {
        return;
      }
      disconnected = true;
      if (init.signal) {
        init.signal.removeEventListener("abort", onAbort);
      }
      const err = new Error("Kết nối tới tiến trình nền bị ngắt.");
      if (!settledHead) {
        settledHead = true;
        reject(err);
      } else if (!streamClosedOrErrored && streamController !== null) {
        streamClosedOrErrored = true;
        try {
          streamController.error(err);
        } catch {
          // Stream có thể đã đóng hoặc bị huỷ trước đó.
        }
        streamController = null;
      }
    });

    port.onMessage.addListener((message: ToContent) => {
      if (disconnected) {
        return;
      }

      if (message.type === "head") {
        if (settledHead) {
          return;
        }
        settledHead = true;

        try {
          if (NULL_BODY_STATUSES.has(message.status)) {
            streamClosedOrErrored = true;
            resolve(
              new Response(null, {
                status: message.status,
                headers: message.headers,
              }),
            );
            return;
          }

          const stream = new ReadableStream<Uint8Array>({
            start(controller) {
              streamController = controller;
            },
            cancel() {
              streamClosedOrErrored = true;
              streamController = null;
              cleanupPort();
            },
          });

          resolve(
            new Response(stream, {
              status: message.status,
              headers: message.headers,
            }),
          );
        } catch (err) {
          streamClosedOrErrored = true;
          streamController = null;
          cleanupPort();
          reject(err);
        }
        return;
      }

      if (message.type === "chunk") {
        if (!settledHead) {
          failWith(new Error("Nhận dữ liệu trước tiêu đề phản hồi."));
          return;
        }
        if (streamClosedOrErrored || streamController === null) {
          return;
        }
        try {
          const bytes = encoder.encode(message.text);
          if (bytes.byteLength > 0) {
            streamController.enqueue(bytes);
          }
        } catch {
          streamClosedOrErrored = true;
          streamController = null;
          cleanupPort();
        }
        return;
      }

      if (message.type === "end") {
        if (!settledHead) {
          failWith(new Error("Phản hồi kết thúc trước khi nhận tiêu đề."));
          return;
        }
        if (!streamClosedOrErrored && streamController !== null) {
          streamClosedOrErrored = true;
          try {
            streamController.close();
          } catch {
            // Stream có thể đã đóng hoặc bị huỷ trước đó.
          }
          streamController = null;
        }
        cleanupPort();
        return;
      }

      if (message.type === "error") {
        failWith(new Error(message.message));
      }
    });

    try {
      port.postMessage({ type: "request", request });
    } catch (err) {
      failWith(err);
    }
  });
}
