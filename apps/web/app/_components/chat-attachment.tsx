"use client";

import { buildImageText, classifyQr, type QrContent } from "@scamlens/core";
import { useState, type ReactNode } from "react";
import { toUploadDataUrl } from "@/lib/image";
import { decodeQrImage } from "@/lib/qr/decode";
import { requestImageText } from "@/lib/requests";
import { useChatPresence } from "./overlay/chat-presence";
import type { SelectionInfo } from "./overlay/selection";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Ảnh gắn vào câu hỏi: chỉ nằm trên máy cho tới khi người dùng bấm Gửi. */
export type ImageAttachment = { preview: string; qr: QrContent | null };

/** Hai ngăn riêng: tối đa một đoạn bôi đen và một ảnh cho mỗi câu hỏi. */
export type PendingAttachment = { selection: SelectionInfo | null; image: ImageAttachment | null };

const EMPTY: PendingAttachment = { selection: null, image: null };

/** Nhận đoạn bôi đen, ảnh chụp vùng, ảnh dán hoặc chọn từ máy khi khung chat đang hiện. */
export function useChatAttachment(visible: boolean) {
  const [pending, setPending] = useState<PendingAttachment>(EMPTY);
  const [problem, setProblem] = useState<string | null>(null);

  const attachImage = async (file: Blob) => {
    setProblem(null);
    if (file.size > MAX_FILE_BYTES) return setProblem("Ảnh lớn quá 10 MB.");
    try {
      const [raw, preview] = await Promise.all([decodeQrImage(file), toUploadDataUrl(file)]);
      setPending((current) => ({ ...current, image: { preview, qr: raw ? classifyQr(raw) : null } }));
    } catch {
      setProblem("Không mở được ảnh này.");
    }
  };

  useChatPresence(visible, {
    onImage: (file) => void attachImage(file),
    onError: setProblem,
    // Bôi đen và bỏ bôi đen chỉ tác động tới ngăn chữ, không đụng tới ảnh đã gắn.
    onSelection: (selection) => setPending((current) => ({ ...current, selection })),
  });

  return {
    pending,
    problem,
    attachImage,
    removeSelection: () => setPending((current) => ({ ...current, selection: null })),
    removeImage: () => setPending((current) => ({ ...current, image: null })),
    clear: () => setPending(EMPTY),
  };
}

/** AI chép chữ trong ảnh, ghép với mã QR đọc trên máy; không dài quá `maxLength`. */
export async function readImageAttachment({ preview, qr }: ImageAttachment, maxLength: number): Promise<string> {
  const text = buildImageText(await requestImageText(preview), qr, maxLength);
  if (!text) throw new Error("Không thấy chữ hay mã QR nào trong ảnh.");
  return text;
}

type PreviewProps = { pending: PendingAttachment; onRemoveSelection: () => void; onRemoveImage: () => void };

export function AttachmentPreview({ pending, onRemoveSelection, onRemoveImage }: PreviewProps) {
  const { selection, image } = pending;
  return (
    <>
      {selection && (
        <Slot title="Đoạn đã chọn (chưa gửi)" removeLabel="Bỏ đoạn đã chọn" onRemove={onRemoveSelection}>
          <p className="line-clamp-2 text-xs text-slate-700 italic">“{selection.text}”</p>
        </Slot>
      )}
      {image && (
        <Slot
          title="Ảnh đã chọn (chưa gửi)"
          removeLabel="Bỏ ảnh đã chọn"
          onRemove={onRemoveImage}
          // eslint-disable-next-line @next/next/no-img-element -- ảnh tạm trong bộ nhớ
          thumbnail={<img src={image.preview} alt="Ảnh đã chọn" className="size-14 rounded-lg bg-white object-contain" />}
        >
          <p className="text-[11px] leading-snug text-slate-600">
            Bấm Gửi thì ảnh được chuyển nguyên cho AI (DeepSeek, máy chủ tại Trung Quốc) để đọc chữ; thông tin trong ảnh
            không được che.
          </p>
        </Slot>
      )}
    </>
  );
}

type SlotProps = {
  title: string;
  removeLabel: string;
  onRemove: () => void;
  thumbnail?: ReactNode;
  children: ReactNode;
};

function Slot({ title, removeLabel, onRemove, thumbnail, children }: SlotProps) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2">
      {thumbnail}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold text-indigo-800">{title}</p>
        {children}
      </div>
      <button type="button" onClick={onRemove} aria-label={removeLabel} className="text-slate-500">
        ✕
      </button>
    </div>
  );
}
