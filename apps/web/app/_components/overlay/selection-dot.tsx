import { useId } from "react";
import { SCAMLENS_UI_ATTR } from "./selection";

type Props = {
  x: number;
  y: number;
  onActivate: () => void;
};

const HIT_SIZE = 34;
const SHIELD_PATH = "M16 3.5C19.4 6.4 23.6 7.9 28 8.5V17C28 24.8 22.8 30.2 16 33C9.2 30.2 4 24.8 4 17V8.5C8.4 7.9 12.6 6.4 16 3.5Z";

/** Khiên viền sáng chuyển từ đỏ sang xanh tím. Nền tối để viền sáng nổi được trên trang nền trắng. */
function NeonShield() {
  const gradient = useId();
  return (
    <svg viewBox="0 0 32 36" className="h-8 w-7 overflow-visible" aria-hidden>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="10%" stopColor="#ff2d3d" />
          <stop offset="50%" stopColor="#e145d8" />
          <stop offset="90%" stopColor="#4f5bff" />
        </linearGradient>
      </defs>
      <path d={SHIELD_PATH} fill="#0d0820" stroke={`url(#${gradient})`} strokeWidth="3" strokeLinejoin="round" />
      {/* Lõi sáng mảnh giữa viền, cho giống đèn neon. */}
      <path d={SHIELD_PATH} fill="none" stroke="#fff" strokeWidth="0.8" strokeLinejoin="round" opacity="0.75" />
    </svg>
  );
}

/** Biểu tượng khiên hiện ở cuối đoạn bôi đen. Vùng bấm lớn hơn hình để dễ trúng. */
export function SelectionDot({ x, y, onActivate }: Props) {
  const left = Math.max(4, Math.min(x + 2, window.innerWidth - HIT_SIZE - 4));
  const top = Math.max(4, Math.min(y - 8, window.innerHeight - HIT_SIZE - 4));

  return (
    <button
      type="button"
      {...{ [SCAMLENS_UI_ATTR]: "" }}
      aria-label="Kiểm tra lừa đảo cho đoạn đã bôi đen"
      title="ScamLens VN: kiểm tra đoạn này"
      // Chặn mousedown để vùng bôi đen không bị mất trước khi click.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onActivate}
      className="group fixed z-[2147483646] flex items-center justify-center"
      style={{ left, top, width: HIT_SIZE, height: HIT_SIZE }}
    >
      <span className="scamlens-glow block transition-transform duration-150 group-hover:scale-125">
        <NeonShield />
      </span>
    </button>
  );
}
