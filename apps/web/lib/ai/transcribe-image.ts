import { TRANSCRIBE_INSTRUCTIONS, TranscriptSchema, transcriptToText } from "@scamlens/core";
import { generateText, Output } from "ai";
import type { ReadImageResponse } from "../api-contract";
import { loadModelConfig } from "./model";

const TIMEOUT_MS = 40_000;
const MAX_OUTPUT_TOKENS = 3000;

export type ImagePayload = { mediaType: string; base64: string };

/** AI chép chữ trong ảnh. Ảnh được gửi nguyên cho nhà cung cấp model và không lưu ở máy chủ. */
export async function transcribeImage({ mediaType, base64 }: ImagePayload): Promise<ReadImageResponse> {
  const config = loadModelConfig();
  const { output } = await generateText({
    model: config.model,
    instructions: TRANSCRIBE_INSTRUCTIONS,
    messages: [{ role: "user", content: [{ type: "file", mediaType, data: base64 }] }],
    output: Output.object({ schema: TranscriptSchema }),
    temperature: 0,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(TIMEOUT_MS),
    ...(config.providerOptions ? { providerOptions: config.providerOptions } : {}),
  });
  return { text: transcriptToText(output), description: output.description?.trim() ?? "", model: config.label };
}
