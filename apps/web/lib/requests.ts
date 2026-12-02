/** Gọi API của MoSafeMe từ trình duyệt. */
import type { ChatRequest, Evidence, LinkTarget } from "@scamlens/core";
import {
  ApiErrorSchema,
  ChatEventSchema,
  ReadImageResponseSchema,
  StreamEventSchema,
  type AnalyzeResponse,
  type ChatEvent,
  type ReadImageResponse,
} from "./api-contract";
import { apiFetch } from "@/lib/platform";
import { readLines } from "./read-lines";

export class SessionLimitError extends Error {}

async function post(path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  const res = await apiFetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    ...(signal ? { signal } : {}),
  });
  if (res.ok) return res;
  const err = ApiErrorSchema.safeParse(await res.json().catch(() => null));
  if (!err.success) throw new Error("Máy chủ không phản hồi đúng.");
  if (err.data.code === "session_limit") throw new SessionLimitError(err.data.error);
  throw new Error(err.data.error);
}

export type ChatCheck = Omit<Extract<ChatEvent, { type: "evidence" }>, "type">;

/** Hỏi tiếp về đoạn đã kiểm tra; `onDelta` nhận từng đoạn chữ, `onCheck` nhận kết quả kiểm link. */
export async function requestChat(
  request: ChatRequest,
  signal: AbortSignal,
  { onDelta, onCheck }: { onDelta: (text: string) => void; onCheck: (check: ChatCheck) => void },
): Promise<void> {
  const res = await post("/api/chat", request, signal);
  if (!res.body) throw new Error("Máy chủ không phản hồi đúng.");

  let finished = false;
  let failure: string | null = null;
  await readLines(res.body, (line) => {
    const event = ChatEventSchema.parse(JSON.parse(line));
    if (event.type === "delta") onDelta(event.text);
    else if (event.type === "evidence") onCheck(event);
    else if (event.type === "done") finished = true;
    else failure = event.error;
  }).catch(() => {
    failure ??= "Câu trả lời bị gián đoạn.";
  });
  if (!finished || failure) throw new Error(failure ?? "Câu trả lời bị gián đoạn.");
}

/** AI chép chữ và tả ngắn bức ảnh (data URL). */
export async function requestImageReading(image: string): Promise<ReadImageResponse> {
  const res = await post("/api/read-image", { image });
  const parsed = ReadImageResponseSchema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) throw new Error("Kết quả trả về không đúng định dạng.");
  return parsed.data;
}

export type AnalyzeOptions = {
  /** Gửi tên miền trang đang xem: khi bôi đen hoặc chụp vùng trên trang, không gửi với ảnh tải từ máy. */
  sendPageHost: boolean;
  /** Tài khoản nhận tiền đọc từ mã QR chuyển tiền. */
  qrAccount?: { bankBin: string; accountNumber: string } | undefined;
};

export async function requestAnalysis(
  text: string,
  links: LinkTarget[],
  onPartial: (evidence: Evidence[]) => void,
  options: AnalyzeOptions = { sendPageHost: true },
): Promise<AnalyzeResponse> {
  // Chỉ gửi tên miền của trang đang xem, để cảnh báo khi chính trang đó đáng ngờ.
  const pageHost = options.sendPageHost && typeof location !== "undefined" ? location.hostname : "";
  const res = await post("/api/analyze", {
    text,
    links,
    ...(pageHost ? { pageHost } : {}),
    ...(options.qrAccount ? { qrAccount: options.qrAccount } : {}),
  });
  if (!res.body) throw new Error("Máy chủ không phản hồi đúng.");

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
