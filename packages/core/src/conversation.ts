/** Đoạn hội thoại có ghi rõ ai nói, để AI không nhầm lời người dùng với lời người gửi. */

export type Speaker = "them" | "me";
export type ConversationMessage = { speaker: Speaker; text: string };

export const SPEAKER_LABELS: Record<Speaker, string> = { them: "Người kia", me: "Tôi" };

/** Mỗi tin một dòng "Người kia: …" hoặc "Tôi: …"; bỏ tin rỗng. */
export function formatConversation(messages: readonly ConversationMessage[]): string {
  return messages
    .map((m) => ({ ...m, text: m.text.replace(/\s+/g, " ").trim() }))
    .filter((m) => m.text.length > 0)
    .map((m) => `${SPEAKER_LABELS[m.speaker]}: ${m.text}`)
    .join("\n");
}
