/**
 * Những việc mà trang web và tiện ích trình duyệt làm theo cách khác nhau. Giao diện dùng chung
 * chỉ gọi qua đây; tiện ích thay file này bằng `apps/extension/lib/platform.ts` khi đóng gói.
 */
export { canCaptureScreen, captureScreenFrame } from "./image";
export { decodeQrImage } from "./qr/decode";

/** Gọi API của ScamLens VN. `path` bắt đầu bằng "/api/". */
export function apiFetch(path: string, init: RequestInit): Promise<Response> {
  return fetch(path, init);
}
