"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { cropImage } from "@/lib/image";
import { SCAMLENS_UI_ATTR } from "./selection";

type Point = { x: number; y: number };
type Box = { left: number; top: number; width: number; height: number };

/** Vùng nhỏ hơn mức này coi như bấm nhầm. */
const MIN_SIDE = 12;

type Props = {
  /** Ảnh chụp màn hình (data URL). */
  frame: string;
  onCrop: (image: Blob) => void;
  onCancel: () => void;
  /** Chữ trên nút xác nhận vùng đã chọn. */
  confirmLabel: string;
};

/** Lớp phủ tối, con trỏ dấu cộng, kéo khung để chọn vùng cần kiểm tra. Esc để huỷ. */
export function CropOverlay({ frame, onCrop, onCancel, confirmLabel }: Props) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [start, setStart] = useState<Point | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  /** Toạ độ con trỏ, giữ trong phạm vi ảnh. */
  const pointIn = (e: PointerEvent): Point => {
    const rect = imageRef.current?.getBoundingClientRect();
    if (!rect) return { x: e.clientX, y: e.clientY };
    return {
      x: Math.min(Math.max(e.clientX, rect.left), rect.right),
      y: Math.min(Math.max(e.clientY, rect.top), rect.bottom),
    };
  };

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pointIn(e);
    setStart(p);
    setBox({ left: p.x, top: p.y, width: 0, height: 0 });
    setDragging(true);
  };

  const onMove = (e: PointerEvent) => {
    if (!dragging || !start) return;
    const p = pointIn(e);
    setBox({
      left: Math.min(start.x, p.x),
      top: Math.min(start.y, p.y),
      width: Math.abs(p.x - start.x),
      height: Math.abs(p.y - start.y),
    });
  };

  const ready = !dragging && box !== null && box.width >= MIN_SIDE && box.height >= MIN_SIDE;

  const confirm = async () => {
    const image = imageRef.current;
    if (!image || !box) return;
    const rect = image.getBoundingClientRect();
    const scale = image.naturalWidth / rect.width;
    onCrop(
      await cropImage(image, {
        x: (box.left - rect.left) * scale,
        y: (box.top - rect.top) * scale,
        width: box.width * scale,
        height: box.height * scale,
      }),
    );
  };

  return (
    <div
      {...{ [SCAMLENS_UI_ATTR]: "" }}
      role="dialog"
      aria-label="Chọn vùng cần kiểm tra"
      className="fixed inset-0 z-[100] flex touch-none items-center justify-center bg-black select-none"
    >
      <div className="relative max-w-full cursor-crosshair" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => setDragging(false)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh chụp tạm trong bộ nhớ */}
        <img ref={imageRef} src={frame} alt="Ảnh chụp màn hình" draggable={false} className="block max-h-screen max-w-full" />
        {!box && <div className="absolute inset-0 bg-black/50" />}
      </div>

      {box && (
        <div
          aria-hidden
          className="pointer-events-none fixed border-2 border-dashed border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]"
          style={box}
        />
      )}

      <div className="fixed top-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm shadow-xl">
        <span className="text-slate-600">{ready ? "Đã chọn vùng" : "Kéo chuột để khoanh vùng"}</span>
        {ready && (
          <button type="button" onClick={() => void confirm()} className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white">
            {confirmLabel}
          </button>
        )}
        {ready && (
          <button type="button" onClick={() => setBox(null)} className="rounded-lg bg-slate-100 px-3 py-1.5 font-semibold">
            Chọn lại
          </button>
        )}
        <button type="button" onClick={onCancel} className="rounded-lg px-2 py-1.5 text-slate-500">
          Huỷ (Esc)
        </button>
      </div>
    </div>
  );
}
