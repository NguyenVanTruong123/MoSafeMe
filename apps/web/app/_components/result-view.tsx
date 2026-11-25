"use client";

import type { PaymentQr } from "@scamlens/core";
import { useState } from "react";
import type { AnalyzeResponse } from "@/lib/api-contract";
import { ChatPanel } from "./chat-panel";
import { PaymentQrPanel } from "./payment-qr-panel";
import { ResultPanel } from "./result-panel";

type Props = {
  response: AnalyzeResponse;
  text: string;
  /** Khác null khi đoạn văn bản được đọc từ ảnh. */
  image: { payment: PaymentQr | null } | null;
  skippedLinks: number;
};

/** Màn kết quả và màn hỏi đáp trong cùng một cửa sổ. */
export function ResultView({ response, text, image, skippedLinks }: Props) {
  const [view, setView] = useState<"result" | "chat">("result");
  // Chỉ tạo khung chat khi mở lần đầu, sau đó giữ lại để không mất hội thoại.
  const [chatOpened, setChatOpened] = useState(false);
  const openChat = () => {
    setChatOpened(true);
    setView("chat");
  };

  return (
    <>
      <div className={view === "result" ? "flex flex-col gap-4" : "hidden"}>
        {image && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200">
            Kết quả dựa trên <b>chữ AI đọc từ ảnh</b>, có thể đọc sai. Đối chiếu ở mục “Đoạn đã kiểm tra” phía dưới.
            Ảnh chụp không cho biết địa chỉ thật nằm sau chữ bấm được.
          </p>
        )}
        {skippedLinks > 0 && (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200">
            Đã bỏ qua {skippedLinks} link nội bộ của trang này (tên người, giờ đăng…), không gửi đi. Công cụ không xác
            minh được trang hay tài khoản trên đó là thật hay giả.
          </p>
        )}
        <ResultPanel analyzedText={text} response={response} onChat={openChat} />
        {image?.payment && <PaymentQrPanel payment={image.payment} />}
      </div>
      {chatOpened && (
        <ChatPanel content={text} result={response.result} hidden={view !== "chat"} onBack={() => setView("result")} />
      )}
    </>
  );
}
