"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { SCAMLENS_UI_ATTR, type Anchor } from "./selection";

type Props = {
  anchor: Anchor;
  onClose: () => void;
  badge?: ReactNode;
  children: ReactNode;
};

const WIDTH = 380;
const ESTIMATED_HEIGHT = 460;
const MARGIN = 8;
/** Phần tối thiểu của cửa sổ phải còn trong màn hình để người dùng kéo lại được. */
const KEEP_VISIBLE = 80;

type Point = { x: number; y: number };

/** Đặt cửa sổ ngay dưới đoạn bôi đen; nếu không đủ chỗ thì đặt phía trên. */
function initialPosition(anchor: Anchor): Point {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(WIDTH, vw - MARGIN * 2);
  const x = Math.min(Math.max(anchor.left, MARGIN), vw - width - MARGIN);

  let y = anchor.bottom + 10;
  if (y + ESTIMATED_HEIGHT > vh - MARGIN) {
    const above = anchor.top - ESTIMATED_HEIGHT - 10;
    y = above >= MARGIN ? above : Math.max(MARGIN, vh - ESTIMATED_HEIGHT - MARGIN);
  }
  return { x, y };
}

function clampToViewport(p: Point): Point {
  return {
    x: Math.min(Math.max(p.x, KEEP_VISIBLE - WIDTH), window.innerWidth - KEEP_VISIBLE),
    y: Math.min(Math.max(p.y, 0), window.innerHeight - 48),
  };
}

/** Cửa sổ nổi nằm đè lên trang: kéo bằng thanh tiêu đề, đổi cỡ ở góc dưới, đóng bằng X hoặc Esc. */
export function FloatingWindow({ anchor, onClose, badge, children }: Props) {
  const [pos, setPos] = useState<Point>(() => initialPosition(anchor));
  const dragOffset = useRef<Point | null>(null);
  const userMoved = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Chiều cao thật chỉ biết sau khi hiện nội dung (đang tải → có kết quả).
  // Nếu người dùng chưa tự kéo, đẩy cửa sổ lên để không tràn khỏi đáy màn hình.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(() => {
      if (userMoved.current) return;
      const height = box.offsetHeight;
      setPos((p) => {
        const maxY = window.innerHeight - height - MARGIN;
        return p.y > maxY ? { x: p.x, y: Math.max(MARGIN, maxY) } : p;
      });
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    dragOffset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
    userMoved.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const offset = dragOffset.current;
    if (!offset) return;
    setPos(clampToViewport({ x: e.clientX - offset.x, y: e.clientY - offset.y }));
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    dragOffset.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    <div
      ref={boxRef}
      {...{ [SCAMLENS_UI_ATTR]: "" }}
      role="dialog"
      aria-label="Kết quả kiểm tra của ScamLens VN"
      className="fixed z-[2147483647] flex max-h-[min(78vh,640px)] min-h-40 w-[min(380px,calc(100vw-16px))] min-w-72 resize flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
      style={{ left: pos.x, top: pos.y }}
    >
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="flex shrink-0 cursor-grab touch-none items-center gap-2 border-b border-slate-100 px-3 py-2 select-none active:cursor-grabbing"
      >
        <ShieldIcon />
        <span className="text-sm font-semibold">ScamLens VN</span>
        <div className="ml-auto flex items-center gap-1">
          {badge}
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex size-7 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <svg viewBox="0 0 20 20" className="size-4" aria-hidden>
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
    </div>
  );
}

export function ShieldIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z" fill="#e11d48" />
      {/* Không dùng dấu tích: biểu tượng không được gợi ý "an toàn". */}
      <path d="M12 6.5l5 1.9v3.6c0 3-2 5.6-5 6.6-3-1-5-3.6-5-6.6V8.4l5-1.9z" fill="#fff" opacity="0.35" />
    </svg>
  );
}
