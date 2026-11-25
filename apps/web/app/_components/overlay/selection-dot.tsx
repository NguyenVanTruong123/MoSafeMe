import { SCAMLENS_UI_ATTR } from "./selection";

type Props = {
  x: number;
  y: number;
  onActivate: () => void;
};

const HIT_SIZE = 24;

/** Chấm nhỏ hiện ở cuối đoạn bôi đen. Vùng bấm lớn hơn chấm để dễ trúng. */
export function SelectionDot({ x, y, onActivate }: Props) {
  const left = Math.max(4, Math.min(x + 2, window.innerWidth - HIT_SIZE - 4));
  const top = Math.max(4, Math.min(y - 4, window.innerHeight - HIT_SIZE - 4));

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
      <span className="scamlens-dot block size-3 rounded-full bg-rose-500 ring-2 ring-white shadow-md transition-transform duration-150 group-hover:scale-150" />
    </button>
  );
}
