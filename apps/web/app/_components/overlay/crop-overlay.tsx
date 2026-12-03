"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { cropImage } from "@/lib/image";
import {
  MIN_SIDE,
  boxFromPoints,
  clampPoint,
  moveBox,
  placeToolbar,
  resizeBox,
  type Box,
  type Handle,
  type Point,
} from "./crop-geometry";
import { SCAMLENS_UI_ATTR } from "./selection";

/** Thao tác đang kéo: vẽ khung mới, dời khung hoặc chỉnh cỡ bằng tay nắm. */
type Drag = { mode: "draw" | "move" | Handle; from: Point; box: Box };

/** Vị trí của 8 tay nắm quanh khung và hình vẽ của chúng (góc hình chữ L, cạnh là vạch ngắn). */
const HANDLES: { id: Handle; spot: string; mark: string }[] = [
  { id: "nw", spot: "-left-3 -top-3 cursor-nwse-resize", mark: "left-2.5 top-2.5 size-3.5 border-t-4 border-l-4" },
  { id: "ne", spot: "-right-3 -top-3 cursor-nesw-resize", mark: "right-2.5 top-2.5 size-3.5 border-t-4 border-r-4" },
  { id: "sw", spot: "-left-3 -bottom-3 cursor-nesw-resize", mark: "left-2.5 bottom-2.5 size-3.5 border-b-4 border-l-4" },
  { id: "se", spot: "-right-3 -bottom-3 cursor-nwse-resize", mark: "right-2.5 bottom-2.5 size-3.5 border-b-4 border-r-4" },
  { id: "n", spot: "left-1/2 -ml-3 -top-3 cursor-ns-resize", mark: "left-0.5 top-2.5 h-1 w-5 bg-white" },
  { id: "s", spot: "left-1/2 -ml-3 -bottom-3 cursor-ns-resize", mark: "left-0.5 bottom-2.5 h-1 w-5 bg-white" },
  { id: "w", spot: "top-1/2 -mt-3 -left-3 cursor-ew-resize", mark: "top-0.5 left-2.5 h-5 w-1 bg-white" },
  { id: "e", spot: "top-1/2 -mt-3 -right-3 cursor-ew-resize", mark: "top-0.5 right-2.5 h-5 w-1 bg-white" },
];

type Props = {
  /** Ảnh chụp màn hình (data URL). */
  frame: string;
  onCrop: (image: Blob) => void;
  onCancel: () => void;
  /** Chữ trên nút xác nhận vùng đã chọn. */
  confirmLabel: string;
};

/**
 * Khung chụp kiểu công cụ chụp màn hình: kéo để khoanh vùng, dời và chỉnh cỡ được;
 * thanh công cụ bám theo khung. Esc để huỷ.
 */
export function CropOverlay({ frame, onCrop, onCancel, confirmLabel }: Props) {
  const imageRef = useRef<HTMLImageElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** Chỗ đặt thanh khi đã có khung; null thì thanh nằm giữa mép trên màn hình. */
  const [spot, setSpot] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const ready = !drag && box !== null;

  // Phải đo thanh sau khi vẽ mới biết đặt vào đâu; làm trước khi trình duyệt hiển thị để không bị nháy.
  useLayoutEffect(() => {
    const toolbar = toolbarRef.current;
    if (!ready || !box || !toolbar) {
      setSpot(null);
      return;
    }
    const place = () =>
      setSpot(
        placeToolbar(
          box,
          { width: toolbar.offsetWidth, height: toolbar.offsetHeight },
          { width: document.documentElement.clientWidth, height: window.innerHeight },
        ),
      );
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [ready, box, confirmLabel]);

  /** Phần màn hình có ảnh: khung không được ra ngoài. */
  const imageBounds = (): Box | null => {
    const rect = imageRef.current?.getBoundingClientRect();
    return rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null;
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    const bounds = imageBounds();
    if (e.button !== 0 || !bounds) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const grabbed = (e.target as HTMLElement).closest<HTMLElement>("[data-drag]")?.dataset.drag as Drag["mode"] | undefined;
    const from = clampPoint({ x: e.clientX, y: e.clientY }, bounds);
    if (grabbed && box) {
      setDrag({ mode: grabbed, from, box });
      return;
    }
    const fresh = boxFromPoints(from, from);
    setBox(fresh);
    setDrag({ mode: "draw", from, box: fresh });
  };

  const onMove = (e: PointerEvent) => {
    const bounds = imageBounds();
    if (!drag || !bounds) return;
    const at = { x: e.clientX, y: e.clientY };
    if (drag.mode === "draw") setBox(boxFromPoints(drag.from, clampPoint(at, bounds)));
    else if (drag.mode === "move") setBox(moveBox(drag.box, at.x - drag.from.x, at.y - drag.from.y, bounds));
    else setBox(resizeBox(drag.box, drag.mode, at, bounds));
  };

  const onUp = () => {
    setDrag(null);
    setBox((current) => (current && current.width >= MIN_SIDE && current.height >= MIN_SIDE ? current : null));
  };

  const confirm = async () => {
    const image = imageRef.current;
    const bounds = imageBounds();
    if (!image || !bounds || !box) return;
    const scale = image.naturalWidth / bounds.width;
    try {
      onCrop(
        await cropImage(image, {
          x: (box.left - bounds.left) * scale,
          y: (box.top - bounds.top) * scale,
          width: box.width * scale,
          height: box.height * scale,
        }),
      );
    } catch {
      // Không cắt được ảnh thì đóng khung chụp, không để màn hình tối kẹt lại.
      onCancel();
    }
  };

  return (
    <div
      {...{ [SCAMLENS_UI_ATTR]: "" }}
      role="dialog"
      aria-label="Chọn vùng cần kiểm tra"
      className="fixed inset-0 z-[100] flex touch-none items-center justify-center bg-black select-none"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh chụp tạm trong bộ nhớ */}
      <img ref={imageRef} src={frame} alt="Ảnh chụp màn hình" draggable={false} className="block max-h-screen max-w-full" />

      <div
        data-testid="crop-surface"
        className={`fixed inset-0 cursor-crosshair overflow-hidden ${box ? "" : "bg-black/50"}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {box && (
          <div
            data-testid="crop-box"
            data-drag="move"
            className="fixed cursor-move border border-dashed border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]"
            style={box}
          >
            {HANDLES.map((handle) => (
              <span key={handle.id} data-drag={handle.id} className={`absolute size-6 ${handle.spot}`}>
                <span className={`absolute rounded-[1px] border-white ${handle.mark}`} />
              </span>
            ))}
          </div>
        )}
      </div>

      <div
        ref={toolbarRef}
        data-testid="crop-toolbar"
        className={`fixed flex w-max items-center gap-1.5 rounded-xl border border-white/15 bg-neutral-800/95 p-1.5 text-sm text-white shadow-2xl ${
          spot ? "" : "inset-x-0 top-2 mx-auto"
        } ${drag ? "invisible" : ""}`}
        style={spot ? { left: spot.left, top: spot.top } : undefined}
      >
        {ready ? (
          <button
            type="button"
            onClick={() => void confirm()}
            className="flex h-9 items-center gap-2 rounded-lg bg-[#a50064] px-4 font-semibold text-white hover:bg-[#c30f7b]"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.8-3.8" strokeLinecap="round" />
            </svg>
            {confirmLabel}
          </button>
        ) : (
          <span className="flex h-9 items-center px-3 text-white/85">Kéo chuột để khoanh vùng</span>
        )}
        <span aria-hidden className="h-5 w-px bg-white/20" />
        <button
          type="button"
          onClick={onCancel}
          aria-label="Huỷ"
          title="Huỷ (Esc)"
          className="flex size-9 items-center justify-center rounded-lg text-white/85 hover:bg-white/15 hover:text-white"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
