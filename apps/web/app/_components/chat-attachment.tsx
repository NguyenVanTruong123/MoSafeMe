"use client";

import { buildImageText, classifyQr, MAX_ATTACHMENT_LENGTH, type QrContent } from "@scamlens/core";
import { useState } from "react";
import { toUploadDataUrl } from "@/lib/image";
import { decodeQrImage } from "@/lib/qr/decode";
import { requestImageText } from "@/lib/requests";
import { useChatPresence } from "./overlay/chat-presence";
import type { SelectionInfo } from "./overlay/selection";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Ảnh gắn vào câu hỏi: chỉ nằm trên máy cho tới khi người dùng bấm Gửi. */
export type ImageAttachment = { preview: string; qr: QrContent | null };

/** Mỗi lượt gắn một thứ: một đoạn bôi đen hoặc một ảnh, cái sau thay cái trước. */
export type PendingAttachment = { kind: "text"; selection: SelectionInfo } | ({ kind: "image" } & ImageAttachment);

/** Nhận đoạn bôi đen, ảnh chụp vùng, ảnh dán hoặc chọn từ máy khi khung chat đang hiện. */
export function useChatAttachment(visible: boolean) {
  const [attachment, setAttachment] = useState<PendingAttachment | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const attachImage = async (image: Blob) => {
    setProblem(null);
    if (image.size > MAX_FILE_BYTES) return setProblem("Ảnh lớn quá 10 MB.");
    try {
      const [raw, preview] = await Promise.all([decodeQrImage(image), toUploadDataUrl(image)]);
      setAttachment({ kind: "image", preview, qr: raw ? classifyQr(raw) : null });
    } catch {
      setProblem("Không mở được ảnh này.");
    }
  };

  useChatPresence(visible, {
    onImage: (image) => void attachImage(image),
    onError: setProblem,
    // Bỏ bôi đen chỉ gỡ đoạn chữ; ảnh đã gắn không còn liên quan tới vùng chọn nên giữ lại.
    onSelection: (selection) =>
      setAttachment((current) => {
        if (selection) return { kind: "text", selection };
        return current?.kind === "image" ? current : null;
      }),
  });

  return { attachment, problem, attachImage, clear: () => setAttachment(null) };
}

/** AI chép chữ trong ảnh, ghép với mã QR đọc trên máy thành đoạn gắn kèm câu hỏi. */
export async function readImageAttachment({ preview, qr }: ImageAttachment): Promise<string> {
  const text = buildImageText(await requestImageText(preview), qr, MAX_ATTACHMENT_LENGTH);
  if (!text) throw new Error("Không thấy chữ hay mã QR nào trong ảnh.");
  return text;
}

export function AttachmentPreview({ attachment, onRemove }: { attachment: PendingAttachment; onRemove: () => void }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2">
      {attachment.kind === "image" && (
        // eslint-disable-next-line @next/next/no-img-element -- ảnh tạm trong bộ nhớ
        <img src={attachment.preview} alt="Ảnh đã chọn" className="size-14 rounded-lg bg-white object-contain" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold text-indigo-800">
          {attachment.kind === "image" ? "Ảnh đã chọn (chưa gửi)" : "Đoạn đã chọn (chưa gửi)"}
        </p>
        {attachment.kind === "text" ? (
          <p className="line-clamp-2 text-xs text-slate-700 italic">“{attachment.selection.text}”</p>
        ) : (
          <p className="text-[11px] leading-snug text-slate-600">
            Bấm Gửi thì ảnh được chuyển nguyên cho AI (DeepSeek, máy chủ tại Trung Quốc) để đọc chữ; thông tin trong ảnh
            không được che.
          </p>
        )}
      </div>
      <button type="button" onClick={onRemove} aria-label="Bỏ phần đã gắn" className="text-slate-500">
        ✕
      </button>
    </div>
  );
}
