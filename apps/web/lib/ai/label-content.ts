import { AiLabelsSchema, buildLabelPrompt, type AiLabels, type Facts } from "@scamlens/core";
import { generateText } from "ai";
import { loadModelConfig } from "./model";

const TIMEOUT_MS = 25_000;
const MAX_OUTPUT_TOKENS = 1500;

export type ContentLabels = { labels: AiLabels; model: string; rawText: string };

/** AI trả lời nhưng sai khuôn; giữ câu trả lời thô để ghi nhật ký khi phát triển. */
export class LabelFormatError extends Error {
  override name = "LabelFormatError";
  constructor(readonly rawText: string) {
    super("AI trả nhãn sai khuôn");
  }
}

/** Lấy đối tượng JSON đầu tiên trong câu trả lời (model đôi khi bọc trong ```json). */
function parseJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new SyntaxError("không thấy JSON");
  return JSON.parse(text.slice(start, end + 1));
}

/**
 * Lần gọi AI duy nhất của một lượt kiểm tra: gửi bài ĐÃ CHE và phiếu các nhánh, nhận nhãn.
 * Kết quả luôn được kiểm lại bằng zod; câu trích được code đối chiếu sau đó.
 * Ném lỗi khi chưa cấu hình, quá giờ hoặc sai khuôn.
 */
export async function labelContent(facts: Facts): Promise<ContentLabels> {
  const config = loadModelConfig();
  const { text } = await generateText({
    model: config.model,
    prompt: buildLabelPrompt(facts),
    temperature: 0,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(TIMEOUT_MS),
    ...(config.providerOptions ? { providerOptions: config.providerOptions } : {}),
  });
  try {
    return { labels: AiLabelsSchema.parse(parseJsonObject(text)), model: config.label, rawText: text };
  } catch {
    throw new LabelFormatError(text);
  }
}
