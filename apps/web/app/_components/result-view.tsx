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
  image: { payment: PaymentQr | null; textUnread?: boolean } | null;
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
            {image.textUnread ? (
              <>
                <b>Chưa đọc được chữ trong ảnh</b>, kết quả chỉ dựa trên mã QR.
              </>
            ) : (
              <>
                Kết quả dựa trên <b>chữ AI đọc từ ảnh</b>, có thể đọc sai. Đối chiếu ở mục “Chúng tôi đã kiểm tra thế
                nào” phía dưới. Ảnh chụp không cho biết địa chỉ thật nằm sau chữ bấm được.
              </>
            )}
          </p>
        )}
        <ResultPanel analyzedText={text} response={response} skippedLinks={skippedLinks} onChat={openChat} />
        {image?.payment && <PaymentQrPanel payment={image.payment} />}
      </div>
      {chatOpened && (
        <ChatPanel content={text} result={response.result} hidden={view !== "chat"} onBack={() => setView("result")} />
      )}
    </>
  );
}
