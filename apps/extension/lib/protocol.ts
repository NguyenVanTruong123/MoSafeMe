/** Thông điệp giữa đoạn mã trong trang (content) và tiến trình nền (background). */

export const API_PORT = "scamlens-api";
export const CAPTURE_MESSAGE = "scamlens-capture";

export type ApiRequest = {
  /** Bắt đầu bằng "/api/". */
  path: string;
  method: "POST" | "DELETE";
  headers: Record<string, string>;
  body: string | null;
};

/** Content → background. */
export type ToBackground = { type: "request"; request: ApiRequest };

/** Background → content: một "head", nhiều "chunk", rồi "end"; hoặc "error" bất kỳ lúc nào. */
export type ToContent =
  | { type: "head"; status: number; headers: Record<string, string> }
  | { type: "chunk"; text: string }
  | { type: "end" }
  | { type: "error"; message: string };

export type CaptureReply = { dataUrl: string } | { error: string };
