"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { canCaptureScreen, isSharingScreen, stopSharingScreen, subscribeSharing } from "@/lib/image";
import { useScamLens } from "../overlay/scamlens-overlay";
import { anchorFromElement } from "../overlay/selection";

const SAMPLE_URL = "/anh-mau.png";
const BUTTON = "rounded-lg bg-slate-100 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-200";

/** Mở cửa sổ kiểm tra ảnh cạnh thanh công cụ. */
export function useImageCheck() {
  const { checkImage } = useScamLens();
  const ref = useRef<HTMLDivElement>(null);
  const check = (image: Blob) => {
    if (ref.current) checkImage(image, anchorFromElement(ref.current));
  };
  return { check, ref };
}

export function ImageCheckBar({ check, ref }: ReturnType<typeof useImageCheck>) {
  const { startCapture } = useScamLens();
  // Chỉ biết trình duyệt có chụp được không sau khi trang chạy ở máy người dùng.
  const [canCapture, setCanCapture] = useState(false);
  useEffect(() => setCanCapture(canCaptureScreen()), []);
  const sharing = useSyncExternalStore(subscribeSharing, isSharingScreen, () => false);

  const checkSample = async () => {
    const res = await fetch(SAMPLE_URL);
    if (res.ok) check(await res.blob());
  };

  return (
    <div ref={ref} className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs select-none">
      <label className={`cursor-pointer focus-within:ring-2 focus-within:ring-indigo-300 ${BUTTON}`}>
        Kiểm tra ảnh
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) check(file);
          }}
        />
      </label>
      {canCapture && (
        <button type="button" onClick={startCapture} className={BUTTON}>
          Chụp vùng (Alt + A)
        </button>
      )}
      <button type="button" onClick={() => void checkSample()} className="text-indigo-600 underline">
        Thử với ảnh mẫu
      </button>
      {sharing ? (
        <span className="text-slate-500" role="status">
          Đang chia sẻ màn hình, chỉ lấy ảnh khi bạn bấm chụp.{" "}
          <button type="button" onClick={stopSharingScreen} className="text-indigo-600 underline">
            Tắt chia sẻ
          </button>
        </span>
      ) : (
        <span className="text-slate-500">Có thể dán ảnh vào ô trên.</span>
      )}
    </div>
  );
}
