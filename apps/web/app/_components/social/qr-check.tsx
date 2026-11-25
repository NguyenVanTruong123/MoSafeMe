"use client";

import { classifyQr } from "@scamlens/core";
import { useCallback, useRef, useState } from "react";
import { MAX_TEXT_LENGTH } from "@/lib/api-contract";
import { decodeQrImage } from "@/lib/qr/decode";
import { useScamLens } from "../overlay/scamlens-overlay";
import { anchorFromElement } from "../overlay/selection";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const SAMPLE_URL = "/qr-mau.png";

/** Đọc ảnh có mã QR rồi mở cửa sổ kết quả cạnh `ref`. */
export function useQrCheck() {
  const { analyze, showPayment } = useScamLens();
  const [message, setMessage] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const check = useCallback(
    async (file: Blob) => {
      if (file.size > MAX_FILE_BYTES) return setMessage("Ảnh lớn quá 10 MB.");
      setMessage("Đang đọc mã QR…");
      const raw = await decodeQrImage(file);
      if (!raw || !ref.current) return setMessage("Không đọc được mã QR trong ảnh này.");
      setMessage(null);
      const content = classifyQr(raw);
      const anchor = anchorFromElement(ref.current);
      if (content.kind === "payment") return showPayment(content.payment, anchor);
      analyze(`Mã QR trong ảnh chứa: ${content.text}`.slice(0, MAX_TEXT_LENGTH), anchor);
    },
    [analyze, showPayment],
  );

  return { check, message, ref };
}

export function QrCheckBar({ check, message, ref }: ReturnType<typeof useQrCheck>) {
  const checkSample = async () => {
    const res = await fetch(SAMPLE_URL);
    if (res.ok) await check(await res.blob());
  };

  return (
    <div ref={ref} className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs select-none">
      <label className="cursor-pointer rounded-lg bg-slate-100 px-3 py-1.5 font-semibold text-slate-700 focus-within:ring-2 focus-within:ring-indigo-300 hover:bg-slate-200">
        Kiểm tra ảnh mã QR
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void check(file);
          }}
        />
      </label>
      <button type="button" onClick={() => void checkSample()} className="text-indigo-600 underline">
        Thử với mã QR mẫu
      </button>
      <span className="text-slate-500" role="status">
        {message ?? "Có thể dán ảnh vào ô trên. Ảnh được đọc ngay trên máy bạn."}
      </span>
    </div>
  );
}
