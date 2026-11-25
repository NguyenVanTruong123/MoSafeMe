import {
  buildAnalysisInstructions,
  buildAnalysisPrompt,
  KNOWLEDGE_BASE,
  LlmAnalysisSchema,
  toRawAnalysis,
  type LinkContext,
} from "@scamlens/core";
import { generateText, Output } from "ai";
import { loadModelConfig } from "./model";

const TIMEOUT_MS = 25_000;
const MAX_OUTPUT_TOKENS = 1500;

export type ContentAnalysis = {
  /** Đầu vào cho `finalizeAnalysis`. */
  raw: unknown;
  model: string;
};

/** Gửi văn bản ĐÃ CHE dữ liệu nhạy cảm cho model. Ném lỗi nếu chưa cấu hình, quá hạn hoặc sai khuôn. */
export async function analyzeContent(redactedText: string, links: LinkContext): Promise<ContentAnalysis> {
  const config = loadModelConfig();
  const { output } = await generateText({
    model: config.model,
    instructions: buildAnalysisInstructions(),
    prompt: buildAnalysisPrompt(redactedText, links),
    output: Output.object({ schema: LlmAnalysisSchema }),
    temperature: 0,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(TIMEOUT_MS),
    ...(config.providerOptions ? { providerOptions: config.providerOptions } : {}),
  });
  return { raw: toRawAnalysis(output, KNOWLEDGE_BASE, links), model: config.label };
}
