"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { readSelection, SCAMLENS_UI_ATTR, type SelectionInfo } from "./selection";

/** Khung chat báo cho lớp phủ biết nó đang hiện. */
export const ChatPresenceContext = createContext<(visible: boolean) => void>(() => {});

/**
 * Đoạn đang bôi đen trên trang để gắn vào câu hỏi, khi khung chat đang hiện.
 * Bỏ bôi đen bằng cách bấm ra chỗ khác trên trang thì mất; thao tác trong cửa sổ ScamLens
 * (kể cả bấm vào ô nhập) không làm mất đoạn đang gắn.
 */
export function usePageAttachment(visible: boolean) {
  const setChatVisible = useContext(ChatPresenceContext);
  const [attachment, setAttachment] = useState<SelectionInfo | null>(null);

  useEffect(() => {
    if (!visible) return;
    setChatVisible(true);
    const onRelease = (e: Event) => {
      const target = e.target;
      if (target instanceof Element && target.closest(`[${SCAMLENS_UI_ATTR}]`)) return;
      // Đợi trình duyệt cập nhật xong vùng chọn.
      window.setTimeout(() => setAttachment(readSelection()), 0);
    };
    const events = ["mouseup", "keyup", "touchend"] as const;
    events.forEach((name) => document.addEventListener(name, onRelease));
    return () => {
      events.forEach((name) => document.removeEventListener(name, onRelease));
      setChatVisible(false);
    };
  }, [visible, setChatVisible]);

  return { attachment, clearAttachment: () => setAttachment(null) };
}
