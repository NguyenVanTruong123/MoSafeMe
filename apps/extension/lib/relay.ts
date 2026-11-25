import type { ApiRequest, ToContent } from "./protocol";

/** Giao diện cổng tối thiểu phía background để chuyển tiếp yêu cầu API. */
export type RelayPort = {
  postMessage(message: ToContent): void;
  onMessage: { addListener(fn: (message: unknown) => void): void };
  onDisconnect: { addListener(fn: () => void): void };
};

const ALLOWED_PATH_RE = /^\/api\/[a-z-]+$/;
const INVALID_REQUEST_MESSAGE = "Yêu cầu không hợp lệ.";
const NETWORK_ERROR_MESSAGE = "Không thể kết nối tới máy chủ.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseHeaders(raw: unknown): Record<string, string> | null {
  if (!isRecord(raw)) {
    return null;
  }
  const headers: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value !== "string") {
      return null;
    }
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      continue;
    }
    headers[key] = value;
  }
  return headers;
}

function parseRequestMessage(message: unknown): ApiRequest | null {
  if (!isRecord(message) || message["type"] !== "request") {
    return null;
  }
  const rawRequest = message["request"];
  if (!isRecord(rawRequest)) {
    return null;
  }
  const path = rawRequest["path"];
  const method = rawRequest["method"];
  const body = rawRequest["body"];
  if (typeof path !== "string") {
    return null;
  }
  if (method !== "POST" && method !== "DELETE") {
    return null;
  }
  if (typeof body !== "string" && body !== null) {
    return null;
  }
  const headers = parseHeaders(rawRequest["headers"]);
  if (headers === null) {
    return null;
  }
  return { path, method, headers, body };
}

function buildTargetUrl(apiBase: string, path: string): { baseUrl: URL; targetUrl: URL } | null {
  if (!ALLOWED_PATH_RE.test(path)) {
    return null;
  }
  try {
    const baseUrl = new URL(apiBase);
    if (baseUrl.protocol !== "http:" && baseUrl.protocol !== "https:") {
      return null;
    }
    const targetUrl = new URL(path, baseUrl);
    if (targetUrl.origin !== baseUrl.origin) {
      return null;
    }
    return { baseUrl, targetUrl };
  } catch {
    return null;
  }
}

function buildResponseHeaders(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  const contentType = headers.get("content-type");
  if (contentType !== null) {
    result["content-type"] = contentType;
  }
  return result;
}

/**
 * Xử lý một kết nối port từ content script: nhận một yêu cầu API, gọi fetch với
 * cookie đăng nhập và truyền dần phần thân phản hồi dạng văn bản qua port.
 */
export function handleApiPort(
  port: RelayPort,
  apiBase: string,
  fetchFn: typeof fetch = fetch,
): void {
  let disconnected = false;
  let handled = false;
  const controller = new AbortController();

  const safePost = (message: ToContent): void => {
    if (disconnected) {
      return;
    }
    try {
      port.postMessage(message);
    } catch {
      disconnected = true;
      controller.abort();
    }
  };

  port.onDisconnect.addListener(() => {
    disconnected = true;
    controller.abort();
  });

  const processMessage = async (message: unknown): Promise<void> => {
    const request = parseRequestMessage(message);
    if (request === null) {
      safePost({ type: "error", message: INVALID_REQUEST_MESSAGE });
      return;
    }

    const resolved = buildTargetUrl(apiBase, request.path);
    if (resolved === null) {
      safePost({ type: "error", message: INVALID_REQUEST_MESSAGE });
      return;
    }

    const init: RequestInit = {
      method: request.method,
      headers: request.headers,
      credentials: "include",
      signal: controller.signal,
    };
    if (request.body !== null) {
      init.body = request.body;
    }

    try {
      const response = await fetchFn(resolved.targetUrl.toString(), init);
      if (disconnected || controller.signal.aborted) {
        await response.body?.cancel().catch(() => undefined);
        return;
      }

      if (response.url) {
        const finalUrl = new URL(response.url, resolved.baseUrl);
        if (finalUrl.origin !== resolved.baseUrl.origin) {
          await response.body?.cancel().catch(() => undefined);
          safePost({ type: "error", message: INVALID_REQUEST_MESSAGE });
          return;
        }
      }

      safePost({
        type: "head",
        status: response.status,
        headers: buildResponseHeaders(response.headers),
      });

      if (!response.body) {
        safePost({ type: "end" });
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      try {
        while (true) {
          if (disconnected || controller.signal.aborted) {
            await reader.cancel().catch(() => undefined);
            return;
          }
          const { done, value } = await reader.read();
          if (done) {
            break;
          }
          if (disconnected || controller.signal.aborted) {
            await reader.cancel().catch(() => undefined);
            return;
          }
          const text = decoder.decode(value, { stream: true });
          if (text.length > 0) {
            safePost({ type: "chunk", text });
          }
        }

        const tail = decoder.decode();
        if (tail.length > 0) {
          safePost({ type: "chunk", text: tail });
        }
        safePost({ type: "end" });
      } finally {
        reader.releaseLock();
      }
    } catch {
      safePost({ type: "error", message: NETWORK_ERROR_MESSAGE });
    }
  };

  port.onMessage.addListener((message: unknown) => {
    if (handled || disconnected) {
      return;
    }
    handled = true;
    void processMessage(message);
  });
}
