/** Chọn model theo biến môi trường. Chỉ chạy ở máy chủ; không ghi cứng tên model hay key. */
import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { createDeepSeek } from "@ai-sdk/deepseek";
import type { LanguageModel } from "ai";

export type ModelConfig = {
  model: LanguageModel;
  /** Tên hiển thị dạng "nhà-cung-cấp/mã-model". */
  label: string;
  /** Tuỳ chọn riêng của nhà cung cấp. */
  providerOptions?: { deepseek: { thinking: { type: "disabled" } } };
};

export class ModelConfigError extends Error {
  override name = "ModelConfigError";
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new ModelConfigError(`Thiếu biến môi trường ${name}.`);
  return value;
}

export function loadModelConfig(): ModelConfig {
  const provider = required("AI_PROVIDER");
  const modelId = required("MODEL_ID");
  const label = `${provider}/${modelId}`;

  switch (provider) {
    case "deepseek": {
      const deepseek = createDeepSeek({ apiKey: required("DEEPSEEK_API_KEY") });
      // Đường nhanh cần trả lời sớm nên tắt chế độ suy luận dài.
      return { model: deepseek(modelId), label, providerOptions: { deepseek: { thinking: { type: "disabled" } } } };
    }
    case "bedrock": {
      // Dùng tên BEDROCK_*: Amplify không cho đặt biến môi trường bắt đầu bằng "AWS".
      // Không có BEDROCK_API_KEY thì SDK tự dùng thông tin xác thực AWS trong môi trường.
      const apiKey = process.env.BEDROCK_API_KEY?.trim();
      const bedrock = createAmazonBedrock({
        region: process.env.BEDROCK_REGION?.trim() || process.env.AWS_REGION?.trim() || "ap-southeast-1",
        ...(apiKey ? { apiKey } : {}),
      });
      return { model: bedrock(modelId), label };
    }
    default:
      throw new ModelConfigError("AI_PROVIDER phải là deepseek hoặc bedrock.");
  }
}
