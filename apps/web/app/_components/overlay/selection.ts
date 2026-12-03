import { filterPageLinks, formatConversation, type ConversationMessage, type LinkTarget } from "@scamlens/core";
import { MAX_LINKS, MAX_TEXT_LENGTH, MIN_TEXT_LENGTH } from "@/lib/api-contract";

/** Hình chữ nhật trên màn hình (toạ độ viewport) của vùng bôi đen hoặc nút bấm. */
export type Anchor = { top: number; bottom: number; left: number; right: number };

export type SelectionInfo = {
  text: string;
  /** Các link nằm trong (hoặc bao quanh) vùng bôi đen, trừ link nội bộ của trang. */
  links: LinkTarget[];
  /** Số link nội bộ của trang đang xem đã bỏ qua, không gửi đi. */
  skippedLinks: number;
  anchor: Anchor;
  /** Điểm cuối đoạn bôi đen, nơi đặt chấm. */
  end: { x: number; y: number };
};

/** Phần tử thuộc giao diện của MoSafeMe: không bắt bôi đen bên trong. */
export const SCAMLENS_UI_ATTR = "data-scamlens-ui";

/**
 * Gắn trên thẻ <html> của trang demo MoSafeMe. Trang đã có sẵn MoSafeMe, nên tiện ích thấy thuộc tính này
 * thì không chạy, tránh hai khung chụp hay hai nút khiên chồng nhau.
 */
export const MOSAFEME_PAGE_ATTR = "data-mosafeme-page";

function isIgnoredNode(node: Node | null): boolean {
  const el = node instanceof Element ? node : node?.parentElement;
  if (!el) return true;
  return el.closest(`[${SCAMLENS_UI_ATTR}], input, textarea, [contenteditable="true"]`) !== null;
}

/**
 * Lấy địa chỉ thật của các link chạm vào vùng chọn: chữ hiển thị có thể khác nơi bấm tới.
 * Link trỏ về chính trang đang xem (tên người, giờ đăng…) bị bỏ ngay tại máy người dùng.
 */
function readLinks(range: Range): { links: LinkTarget[]; skipped: number } {
  const node = range.commonAncestorContainer;
  const root = node instanceof Element ? node : node.parentElement;
  if (!root) return { links: [], skipped: 0 };
  const outer = root.closest<HTMLAnchorElement>("a[href]");
  const inner = Array.from(root.querySelectorAll<HTMLAnchorElement>("a[href]")).filter((a) => range.intersectsNode(a));
  const targets = (outer ? [outer, ...inner] : inner)
    .filter((a) => a.protocol === "http:" || a.protocol === "https:")
    .map((a) => ({ text: (a.textContent ?? "").trim().slice(0, 500), href: a.href.slice(0, 2000) }));
  const { links, skipped } = filterPageLinks(targets, location.href);
  return { links: links.slice(0, MAX_LINKS), skipped };
}

/**
 * Vùng chọn nằm trong khung chat đã đánh dấu thì ghép lại theo từng tin kèm người nói.
 * Trả về null khi không biết chắc ai nói: gắn nhãn sai tệ hơn không gắn.
 */
function readConversation(range: Range): string | null {
  const node = range.commonAncestorContainer;
  const root = node instanceof Element ? node : node.parentElement;
  const conversation = root?.closest("[data-sl-conversation]");
  if (!conversation) return null;

  const messages: ConversationMessage[] = [];
  for (const el of conversation.querySelectorAll<HTMLElement>("[data-sl-speaker]")) {
    const body = el.querySelector("[data-sl-message]");
    const speaker = el.dataset.slSpeaker;
    if (!body || (speaker !== "them" && speaker !== "me") || !range.intersectsNode(body)) continue;
    // Cắt vùng chọn cho vừa trong nội dung tin, để không lấy giờ gửi hay tin bên cạnh.
    const part = document.createRange();
    part.selectNodeContents(body);
    if (range.compareBoundaryPoints(Range.START_TO_START, part) > 0) part.setStart(range.startContainer, range.startOffset);
    if (range.compareBoundaryPoints(Range.END_TO_END, part) < 0) part.setEnd(range.endContainer, range.endOffset);
    messages.push({ speaker, text: part.toString() });
  }
  return formatConversation(messages) || null;
}

/** Đọc vùng đang bôi đen trên trang. Trả về null nếu không có hoặc không hợp lệ. */
export function readSelection(): SelectionInfo | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  if (isIgnoredNode(selection.anchorNode) || isIgnoredNode(selection.focusNode)) return null;

  const text = selection.toString().replace(/\s+\n/g, "\n").trim();
  if (text.length < MIN_TEXT_LENGTH) return null;

  const range = selection.getRangeAt(0);
  const conversationText = readConversation(range);
  const { links, skipped } = readLinks(range);
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
  const box = range.getBoundingClientRect();
  const last = rects[rects.length - 1] ?? box;

  return {
    text: (conversationText ?? text).slice(0, MAX_TEXT_LENGTH),
    links,
    skippedLinks: skipped,
    anchor: { top: box.top, bottom: box.bottom, left: box.left, right: box.right },
    end: { x: last.right, y: last.bottom },
  };
}

export function anchorFromElement(el: Element): Anchor {
  const r = el.getBoundingClientRect();
  return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
}
