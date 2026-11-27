import { SCAMLENS_UI_ATTR } from "./selection";
import { ShieldIcon } from "./shield-logo";

type Props = {
  x: number;
  y: number;
  onActivate: () => void;
};

/** Đường kính phần tròn bao khiên, cũng là chiều cao của nút. */
const HIT_SIZE = 40;
/** Bề rộng khi đã bung nhãn, dùng để chọn hướng bung. */
const EXPANDED_WIDTH = 110;
const MARGIN = 4;

const clamp = (value: number, max: number) => Math.max(MARGIN, Math.min(value, max));

/**
 * Biểu tượng khiên hiện ở cuối đoạn bôi đen; rê chuột vào thì bung chữ "Kiểm tra".
 * Sát mép phải thì chữ bung sang trái để khiên đứng yên và không tràn màn hình.
 */
export function SelectionDot({ x, y, onActivate }: Props) {
  const screenWidth = document.documentElement.clientWidth;
  const left = clamp(x - 1, screenWidth - HIT_SIZE - MARGIN);
  const top = clamp(y - 11, window.innerHeight - HIT_SIZE - MARGIN);
  const opensLeft = left + EXPANDED_WIDTH > screenWidth - MARGIN;

  return (
    <button
      type="button"
      {...{ [SCAMLENS_UI_ATTR]: "" }}
      aria-label="Kiểm tra lừa đảo cho đoạn đã bôi đen"
      title="MoSafeMe: kiểm tra đoạn này"
      // Chặn mousedown để vùng bôi đen không bị mất trước khi click.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onActivate}
      className={`scamlens-trigger group fixed z-[2147483646] flex items-center rounded-full transition-[background-color,box-shadow] duration-300 ease-out select-none hover:bg-[#a50064] hover:shadow-lg focus-visible:bg-[#a50064] ${
        opensLeft ? "flex-row-reverse" : ""
      }`}
      style={{ height: HIT_SIZE, top, ...(opensLeft ? { right: screenWidth - left - HIT_SIZE } : { left }) }}
    >
      <span className="flex items-center justify-center" style={{ width: HIT_SIZE, height: HIT_SIZE }}>
        <span className="scamlens-glow block transition-transform duration-150 group-hover:scale-105">
          <ShieldIcon className="block size-7" />
        </span>
      </span>
      {/* Cột co giãn từ 0 đến đúng bề rộng chữ nên chữ trượt ra đều, không khựng. */}
      <span className="grid grid-cols-[0fr] opacity-0 transition-[grid-template-columns,opacity] duration-300 ease-out group-hover:grid-cols-[1fr] group-hover:opacity-100 group-focus-visible:grid-cols-[1fr] group-focus-visible:opacity-100">
        <span className="min-w-0 overflow-hidden">
          <span className={`block text-[13px] leading-none font-semibold whitespace-nowrap text-white ${opensLeft ? "pl-2.5" : "pr-2.5"}`}>
            Kiểm tra
          </span>
        </span>
      </span>
    </button>
  );
}
