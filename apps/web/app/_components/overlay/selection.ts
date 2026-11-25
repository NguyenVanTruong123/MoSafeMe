import type { LinkTarget } from "@scamlens/core";
import { MAX_LINKS, MAX_TEXT_LENGTH, MIN_TEXT_LENGTH } from "@/lib/api-contract";

/** Hình chữ nhật trên màn hình (toạ độ viewport) của vùng bôi đen hoặc nút bấm. */
export type Anchor = { top: number; bottom: number; left: number; right: number };

export type SelectionInfo = {
  text: string;
  /** Các link nằm trong (hoặc bao quanh) vùng bôi đen. */
  links: LinkTarget[];
  anchor: Anchor;
  /** Điểm cuối đoạn bôi đen, nơi đặt chấm. */
  end: { x: number; y: number };
};

/** Phần tử thuộc giao diện của ScamLens VN: không bắt bôi đen bên trong. */
export const SCAMLENS_UI_ATTR = "data-scamlens-ui";

function isIgnoredNode(node: Node | null): boolean {
  const el = node instanceof Element ? node : node?.parentElement;
  if (!el) return true;
  return el.closest(`[${SCAMLENS_UI_ATTR}], input, textarea, [contenteditable="true"]`) !== null;
}

/** Lấy địa chỉ thật của các link chạm vào vùng chọn: chữ hiển thị có thể khác nơi bấm tới. */
function readLinks(range: Range): LinkTarget[] {
  const node = range.commonAncestorContainer;
  const root = node instanceof Element ? node : node.parentElement;
  if (!root) return [];
  const outer = root.closest<HTMLAnchorElement>("a[href]");
  const inner = Array.from(root.querySelectorAll<HTMLAnchorElement>("a[href]")).filter((a) => range.intersectsNode(a));
  return (outer ? [outer, ...inner] : inner)
    .filter((a) => a.protocol === "http:" || a.protocol === "https:")
    .slice(0, MAX_LINKS)
    .map((a) => ({ text: (a.textContent ?? "").trim().slice(0, 500), href: a.href.slice(0, 2000) }));
}

/** Đọc vùng đang bôi đen trên trang. Trả về null nếu không có hoặc không hợp lệ. */
export function readSelection(): SelectionInfo | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  if (isIgnoredNode(selection.anchorNode) || isIgnoredNode(selection.focusNode)) return null;

  const text = selection.toString().replace(/\s+\n/g, "\n").trim();
  if (text.length < MIN_TEXT_LENGTH) return null;

  const range = selection.getRangeAt(0);
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
  const box = range.getBoundingClientRect();
  const last = rects[rects.length - 1] ?? box;

  return {
    text: text.slice(0, MAX_TEXT_LENGTH),
    links: readLinks(range),
    anchor: { top: box.top, bottom: box.bottom, left: box.left, right: box.right },
    end: { x: last.right, y: last.bottom },
  };
}

export function anchorFromElement(el: Element): Anchor {
  const r = el.getBoundingClientRect();
  return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
}
