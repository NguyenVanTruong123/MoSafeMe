/** Gọi API của ScamLens VN từ trình duyệt. */
import type { Evidence, LinkTarget } from "@scamlens/core";
import { ApiErrorSchema, ReadImageResponseSchema, StreamEventSchema, type AnalyzeResponse } from "./api-contract";
import { readLines } from "./read-lines";

export class SessionLimitError extends Error {}

async function post(path: string, body: unknown): Promise<Response> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) return res;
  const err = ApiErrorSchema.safeParse(await res.json().catch(() => null));
  if (!err.success) throw new Error("Máy chủ không phản hồi đúng.");
  if (err.data.code === "session_limit") throw new SessionLimitError(err.data.error);
  throw new Error(err.data.error);
}

/** AI chép chữ trong ảnh (data URL). */
export async function requestImageText(image: string): Promise<string> {
  const res = await post("/api/read-image", { image });
  const parsed = ReadImageResponseSchema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) throw new Error("Kết quả trả về không đúng định dạng.");
  return parsed.data.text;
}

export async function requestAnalysis(
  text: string,
  links: LinkTarget[],
  onPartial: (evidence: Evidence[]) => void,
): Promise<AnalyzeResponse> {
  const res = await post("/api/analyze", { text, links });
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
