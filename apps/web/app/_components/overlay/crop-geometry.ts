/** Tính toán hình học của khung chụp: vẽ, dời, chỉnh cỡ và chỗ đặt thanh công cụ. */

export type Point = { x: number; y: number };
export type Box = { left: number; top: number; width: number; height: number };
export type Size = { width: number; height: number };
/** Tay nắm theo hướng la bàn: cạnh (n, s, e, w) và góc. */
export type Handle = "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";

/** Vùng nhỏ hơn mức này coi như bấm nhầm. */
export const MIN_SIDE = 12;
/** Khoảng cách giữa thanh công cụ và khung. */
export const TOOLBAR_GAP = 10;
/** Khoảng cách tối thiểu giữa thanh công cụ và mép màn hình. */
const SCREEN_MARGIN = 8;

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

export function clampPoint(p: Point, bounds: Box): Point {
  return {
    x: clamp(p.x, bounds.left, bounds.left + bounds.width),
    y: clamp(p.y, bounds.top, bounds.top + bounds.height),
  };
}

export function boxFromPoints(a: Point, b: Point): Box {
  return { left: Math.min(a.x, b.x), top: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) };
}

/** Dời khung, không cho ra ngoài vùng ảnh. */
export function moveBox(box: Box, dx: number, dy: number, bounds: Box): Box {
  return {
    ...box,
    left: clamp(box.left + dx, bounds.left, bounds.left + bounds.width - box.width),
    top: clamp(box.top + dy, bounds.top, bounds.top + bounds.height - box.height),
  };
}

/** Kéo một tay nắm tới điểm mới; cạnh đối diện đứng yên và khung không nhỏ hơn MIN_SIDE. */
export function resizeBox(box: Box, handle: Handle, to: Point, bounds: Box): Box {
  const p = clampPoint(to, bounds);
  let left = box.left;
  let top = box.top;
  let right = box.left + box.width;
  let bottom = box.top + box.height;
  if (handle.includes("w")) left = Math.min(p.x, right - MIN_SIDE);
  if (handle.includes("e")) right = Math.max(p.x, left + MIN_SIDE);
  if (handle.includes("n")) top = Math.min(p.y, bottom - MIN_SIDE);
  if (handle.includes("s")) bottom = Math.max(p.y, top + MIN_SIDE);
  return { left, top, width: right - left, height: bottom - top };
}

export type ToolbarPlacement = "above" | "below" | "inside";

/**
 * Chỗ đặt thanh công cụ: ưu tiên phía trên khung; hết chỗ thì xuống dưới;
 * cả hai đều hết chỗ thì vào trong khung, sát cạnh dưới. Luôn căn giữa theo khung và nằm trong màn hình.
 */
export function placeToolbar(box: Box, toolbar: Size, screen: Size): { left: number; top: number; placement: ToolbarPlacement } {
  const bottom = box.top + box.height;
  const above = box.top - TOOLBAR_GAP - toolbar.height;
  const below = bottom + TOOLBAR_GAP;
  const placement: ToolbarPlacement =
    above >= SCREEN_MARGIN ? "above" : below + toolbar.height <= screen.height - SCREEN_MARGIN ? "below" : "inside";
  const top = { above, below, inside: bottom - TOOLBAR_GAP - toolbar.height }[placement];
  return {
    placement,
    left: clamp(box.left + (box.width - toolbar.width) / 2, SCREEN_MARGIN, screen.width - toolbar.width - SCREEN_MARGIN),
    top: clamp(top, SCREEN_MARGIN, screen.height - toolbar.height - SCREEN_MARGIN),
  };
}
