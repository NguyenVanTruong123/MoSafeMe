import { transcribeImage } from "@/lib/ai/transcribe-image";
import { MAX_IMAGE_BODY_BYTES, ReadImageRequestSchema, type ReadImageResponse } from "@/lib/api-contract";
import { guardQuota, jsonError } from "@/lib/api-guard";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Chép chữ trong ảnh. Không trừ lượt của phiên: lượt được tính ở bước phân tích chữ ngay sau đó,
 * mỗi phiên vẫn bị giới hạn 15 lượt kiểm tra. Không lưu ảnh, không ghi nội dung vào log.
 */
export async function POST(request: Request): Promise<Response> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_IMAGE_BODY_BYTES) return jsonError(413, "Ảnh quá lớn.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Yêu cầu không phải JSON hợp lệ.");
  }
  const input = ReadImageRequestSchema.safeParse(body);
  if (!input.success) return jsonError(400, "Ảnh không đúng định dạng hoặc quá lớn.");

  const quota = guardQuota(request);
  if (quota instanceof Response) return quota;

  const [header = "", base64 = ""] = input.data.image.split(",", 2);
  const mediaType = header.slice("data:".length, header.indexOf(";"));
  try {
    const response: ReadImageResponse = await transcribeImage({ mediaType, base64 });
    return Response.json(response, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    // Chỉ ghi loại lỗi: thông báo của SDK có thể chứa nội dung người dùng.
    console.error("[read-image] AI failed:", err instanceof Error ? err.name : "unknown");
    return jsonError(502, "Chưa đọc được chữ trong ảnh, vui lòng thử lại.");
  }
}
