import { describe, expect, it, vi } from "vitest";
import type { ToBackground, ToContent } from "./protocol";
import { handleApiPort, type RelayPort } from "./relay";
import { portFetch, type TransportPort } from "./transport";

type PortPair = {
  contentPort: TransportPort;
  backgroundPort: RelayPort;
  postRawFromContent: (message: unknown) => void;
  disconnectFromBackground: () => void;
  isDisconnected: () => boolean;
};

function createPortPair(): PortPair {
  const contentMessageListeners: Array<(msg: ToContent) => void> = [];
  const contentDisconnectListeners: Array<() => void> = [];
  const bgMessageListeners: Array<(msg: unknown) => void> = [];
  const bgDisconnectListeners: Array<() => void> = [];
  let disconnected = false;

  const notifyDisconnect = (listeners: Array<() => void>): void => {
    for (const listener of [...listeners]) {
      listener();
    }
  };

  const postToBackground = (message: unknown): void => {
    if (disconnected) {
      throw new Error("Cổng đã ngắt kết nối.");
    }
    queueMicrotask(() => {
      if (disconnected) {
        return;
      }
      for (const listener of [...bgMessageListeners]) {
        listener(message);
      }
    });
  };

  const contentPort: TransportPort = {
    postMessage(message: ToBackground) {
      postToBackground(message);
    },
    disconnect() {
      if (disconnected) {
        return;
      }
      disconnected = true;
      queueMicrotask(() => {
        notifyDisconnect(bgDisconnectListeners);
      });
    },
    onMessage: {
      addListener(fn) {
        contentMessageListeners.push(fn);
      },
    },
    onDisconnect: {
      addListener(fn) {
        contentDisconnectListeners.push(fn);
      },
    },
  };

  const backgroundPort: RelayPort = {
    postMessage(message: ToContent) {
      if (disconnected) {
        throw new Error("Cổng đã ngắt kết nối.");
      }
      queueMicrotask(() => {
        if (disconnected) {
          return;
        }
        for (const listener of [...contentMessageListeners]) {
          listener(message);
        }
      });
    },
    onMessage: {
      addListener(fn) {
        bgMessageListeners.push(fn);
      },
    },
    onDisconnect: {
      addListener(fn) {
        bgDisconnectListeners.push(fn);
      },
    },
  };

  return {
    contentPort,
    backgroundPort,
    postRawFromContent: postToBackground,
    disconnectFromBackground: () => {
      if (disconnected) {
        return;
      }
      disconnected = true;
      queueMicrotask(() => {
        notifyDisconnect(contentDisconnectListeners);
        notifyDisconnect(bgDisconnectListeners);
      });
    },
    isDisconnected: () => disconnected,
  };
}

const API_BASE = "https://scamlens.vn";

describe("relay + transport portFetch", () => {
  it("truyền luồng nhiều chunk có tiếng Việt bị cắt giữa byte UTF-8", async () => {
    const fullText =
      "Cảnh báo: Đường dẫn giả mạo ngân hàng Việt Nam — kiểm tra kỹ trước khi chuyển tiền!";
    const encoded = new TextEncoder().encode(fullText);

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        // Cắt mỗi 2 byte để chắc chắn tách giữa các ký tự UTF-8 3 byte tiếng Việt.
        for (let offset = 0; offset < encoded.byteLength; offset += 2) {
          controller.enqueue(encoded.subarray(offset, offset + 2));
          await Promise.resolve();
        }
        controller.close();
      },
    });

    const fetchMock = vi.fn<typeof fetch>(async () => {
      return new Response(stream, {
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    });

    const pair = createPortPair();
    const response = await portFetch(
      () => {
        handleApiPort(pair.backgroundPort, API_BASE, fetchMock);
        return pair.contentPort;
      },
      "/api/analyze-text",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "xin chào" }),
      },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    const receivedText = await response.text();
    expect(receivedText).toBe(fullText);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://scamlens.vn/api/analyze-text",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "xin chào" }),
      }),
    );
    expect(pair.isDisconnected()).toBe(true);
  });

  it("vẫn resolve Response khi trạng thái là 429", async () => {
    const payload = { error: "Quá nhiều yêu cầu, vui lòng thử lại sau." };
    const fetchMock = vi.fn<typeof fetch>(async () => {
      return new Response(JSON.stringify(payload), {
        status: 429,
        headers: { "content-type": "application/json" },
      });
    });

    const pair = createPortPair();
    const response = await portFetch(
      () => {
        handleApiPort(pair.backgroundPort, API_BASE, fetchMock);
        return pair.contentPort;
      },
      "/api/rate-limit",
      { body: "{}" },
    );

    expect(response.status).toBe(429);
    expect(response.ok).toBe(false);
    expect(await response.json()).toEqual(payload);
  });

  it("từ chối path không hợp lệ và không gọi fetch", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const invalidPath = "/api/secret/../admin";
    const pair = createPortPair();

    await expect(
      portFetch(
        () => {
          handleApiPort(pair.backgroundPort, API_BASE, fetchMock);
          return pair.contentPort;
        },
        invalidPath,
        { method: "POST", body: "du-lieu-nhay-cam" },
      ),
    ).rejects.toThrow("Yêu cầu không hợp lệ.");

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reject khi fetch ném lỗi trước lúc nhận head", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => {
      throw new Error("Mất kết nối mạng nội bộ");
    });

    const pair = createPortPair();
    await expect(
      portFetch(
        () => {
          handleApiPort(pair.backgroundPort, API_BASE, fetchMock);
          return pair.contentPort;
        },
        "/api/check-link",
        { method: "POST", body: "{}" },
      ),
    ).rejects.toThrow("Không thể kết nối tới máy chủ.");
  });

  it("huỷ bằng AbortController trước head thì ngắt port và reject AbortError", async () => {
    const state: { signal: AbortSignal | undefined } = { signal: undefined };
    const fetchMock = vi.fn<typeof fetch>((_input, init) => {
      state.signal = init?.signal ?? undefined;
      return new Promise<Response>(() => {
        // Giữ treo để kiểm tra abort trước head.
      });
    });

    const ac = new AbortController();
    const pair = createPortPair();

    const promise = portFetch(
      () => {
        handleApiPort(pair.backgroundPort, API_BASE, fetchMock);
        return pair.contentPort;
      },
      "/api/stream-chat",
      { method: "POST", body: "{}", signal: ac.signal },
    );

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    ac.abort();

    await expect(promise).rejects.toMatchObject({ name: "AbortError" });
    expect(pair.isDisconnected()).toBe(true);
    await vi.waitFor(() => {
      expect(state.signal?.aborted).toBe(true);
    });
  });

  it("huỷ bằng AbortController sau head thì làm lỗi stream bằng AbortError", async () => {
    const state: { signal: AbortSignal | undefined } = { signal: undefined };
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("Đoạn đầu "));
      },
    });

    const fetchMock = vi.fn<typeof fetch>(async (_input, init) => {
      state.signal = init?.signal ?? undefined;
      return new Response(stream, { status: 200 });
    });

    const ac = new AbortController();
    const pair = createPortPair();

    const response = await portFetch(
      () => {
        handleApiPort(pair.backgroundPort, API_BASE, fetchMock);
        return pair.contentPort;
      },
      "/api/stream-chat",
      { method: "POST", body: "{}", signal: ac.signal },
    );

    expect(response.body).not.toBeNull();
    const reader = response.body!.getReader();
    const first = await reader.read();
    expect(new TextDecoder().decode(first.value)).toBe("Đoạn đầu ");

    ac.abort();

    await expect(reader.read()).rejects.toMatchObject({ name: "AbortError" });
    expect(pair.isDisconnected()).toBe(true);
    await vi.waitFor(() => {
      expect(state.signal?.aborted).toBe(true);
    });
  });

  it("ngắt kết nối giữa chừng sau head làm lỗi stream và abort fetch", async () => {
    const state: { signal: AbortSignal | undefined } = { signal: undefined };
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("Một phần"));
      },
    });

    const fetchMock = vi.fn<typeof fetch>(async (_input, init) => {
      state.signal = init?.signal ?? undefined;
      return new Response(stream, { status: 200 });
    });

    const pair = createPortPair();
    const response = await portFetch(
      () => {
        handleApiPort(pair.backgroundPort, API_BASE, fetchMock);
        return pair.contentPort;
      },
      "/api/stream-chat",
      { method: "POST", body: "{}" },
    );

    expect(response.body).not.toBeNull();
    const reader = response.body!.getReader();
    const first = await reader.read();
    expect(new TextDecoder().decode(first.value)).toBe("Một phần");

    pair.disconnectFromBackground();

    await expect(reader.read()).rejects.toThrow();
    await vi.waitFor(() => {
      expect(state.signal?.aborted).toBe(true);
    });
  });

  it("trạng thái 204 có body null và đóng port sau end", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => {
      return new Response(null, { status: 204 });
    });

    const pair = createPortPair();
    const response = await portFetch(
      () => {
        handleApiPort(pair.backgroundPort, API_BASE, fetchMock);
        return pair.contentPort;
      },
      "/api/session",
      { method: "DELETE" },
    );

    expect(response.status).toBe(204);
    expect(response.body).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      "https://scamlens.vn/api/session",
      expect.objectContaining({ method: "DELETE", credentials: "include" }),
    );
    await vi.waitFor(() => {
      expect(pair.isDisconnected()).toBe(true);
    });
  });

  it("huỷ stream từ phía consumer sẽ ngắt kết nối port", async () => {
    const state: {
      signal: AbortSignal | undefined;
      controller: ReadableStreamDefaultController<Uint8Array> | null;
    } = { signal: undefined, controller: null };

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        state.controller = controller;
        controller.enqueue(new TextEncoder().encode("Mở đầu"));
      },
    });

    const fetchMock = vi.fn<typeof fetch>(async (_input, init) => {
      state.signal = init?.signal ?? undefined;
      return new Response(stream, { status: 200 });
    });

    const pair = createPortPair();
    const response = await portFetch(
      () => {
        handleApiPort(pair.backgroundPort, API_BASE, fetchMock);
        return pair.contentPort;
      },
      "/api/stream-chat",
      { method: "POST", body: "{}" },
    );

    await response.body?.cancel();
    expect(pair.isDisconnected()).toBe(true);
    await vi.waitFor(() => {
      expect(state.signal?.aborted).toBe(true);
    });
    expect(() => state.controller?.close()).not.toThrow();
  });

  it("relay trả về lỗi chung khi nhận thông điệp sai định dạng", async () => {
    const pair = createPortPair();
    const fetchMock = vi.fn<typeof fetch>();
    const received: ToContent[] = [];

    pair.contentPort.onMessage.addListener((msg) => {
      received.push(msg);
    });

    handleApiPort(pair.backgroundPort, API_BASE, fetchMock);
    pair.postRawFromContent({
      type: "unexpected",
      payload: "nội dung nhạy cảm",
    });

    await vi.waitFor(() => {
      expect(received).toEqual([{ type: "error", message: "Yêu cầu không hợp lệ." }]);
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
