import type { ChatMessage } from "@scamlens/core";
import { streamText } from "ai";
import { loadModelConfig } from "./model";

const TIMEOUT_MS = 30_000;
const MAX_OUTPUT_TOKENS = 600;

/** Trả lời của AI, phát ra từng đoạn chữ. Ném lỗi nếu model lỗi giữa chừng hoặc không trả gì. */
export async function* streamChatAnswer(instructions: string, turns: ChatMessage[]): AsyncGenerator<string> {
  const config = loadModelConfig();
  let failure: unknown = null;
  const result = streamText({
    model: config.model,
    instructions,
    messages: turns,
    temperature: 0.2,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(TIMEOUT_MS),
    // Mặc định SDK in cả lỗi ra log, có thể kèm nội dung người dùng; ở đây chỉ ghi nhận.
    onError: ({ error }) => {
      failure = error;
    },
    ...(config.providerOptions ? { providerOptions: config.providerOptions } : {}),
  });
  let received = false;
  for await (const chunk of result.textStream) {
    received = true;
    yield chunk;
  }
  if (failure) throw failure;
  if (!received) throw new Error("Model không trả lời.");
}
