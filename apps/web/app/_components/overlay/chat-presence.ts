"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { readSelection, SCAMLENS_UI_ATTR, type SelectionInfo } from "./selection";

/** Nơi nhận ảnh chụp vùng khi khung chat đang hiện. */
export type ChatImageReceiver = {
  onImage: (image: Blob) => void;
  onError: (message: string) => void;
};

/** Khung chat đăng ký với lớp phủ khi đang hiện, huỷ (null) khi ẩn hoặc đóng. */
export const ChatPresenceContext = createContext<(receiver: ChatImageReceiver | null) => void>(() => {});

/**
 * Báo cho lớp phủ biết khung chat đang hiện, nhận ảnh chụp, và theo dõi đoạn bôi đen trên trang.
 * `onSelection(null)` nghĩa là người dùng bấm ra chỗ khác trên trang nên đoạn bôi đen đã bỏ;
 * thao tác trong cửa sổ MoSafeMe (kể cả bấm vào ô nhập) không tính.
 */
export function useChatPresence(
  visible: boolean,
  handlers: ChatImageReceiver & { onSelection: (selection: SelectionInfo | null) => void },
) {
  const register = useContext(ChatPresenceContext);
  // Giữ hàm mới nhất mà không phải đăng ký lại sau mỗi lần vẽ.
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });
  const [receiver] = useState<ChatImageReceiver>(() => ({
    onImage: (image) => latest.current.onImage(image),
    onError: (message) => latest.current.onError(message),
  }));

  useEffect(() => {
    if (!visible) return;
    register(receiver);
    const onRelease = (e: Event) => {
      const target = e.target;
      if (target instanceof Element && target.closest(`[${SCAMLENS_UI_ATTR}]`)) return;
      // Đợi trình duyệt cập nhật xong vùng chọn.
      window.setTimeout(() => {
        const selection = readSelection();
        // Thả phím (Alt+A, Esc…) không phải là bấm ra chỗ khác nên không gỡ đoạn đang gắn.
        if (selection || e.type !== "keyup") latest.current.onSelection(selection);
      }, 0);
    };
    const events = ["mouseup", "keyup", "touchend"] as const;
    events.forEach((name) => document.addEventListener(name, onRelease));
    return () => {
      events.forEach((name) => document.removeEventListener(name, onRelease));
      register(null);
    };
  }, [visible, register, receiver]);
}
