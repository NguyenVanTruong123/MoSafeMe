import type { QrContent } from "@scamlens/core";
import { PaymentQrPanel } from "./payment-qr-panel";

type Props = {
  /** Ảnh sẽ gửi đi (data URL). */
  preview: string;
  qr: QrContent | null;
  onSend: () => void;
  /** Chỉ kiểm tra link trong mã QR, không gửi ảnh. */
  onCheckLinkOnly: () => void;
};

/** Cho xem ảnh và xin đồng ý trước khi gửi: ảnh không che được thông tin nhạy cảm. */
export function ImageConsentPanel({ preview, qr, onSend, onCheckLinkOnly }: Props) {
  return (
    <div className="flex flex-col gap-4">
      {qr?.kind === "payment" && <PaymentQrPanel payment={qr.payment} />}
      {qr && qr.kind !== "payment" && (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm break-all ring-1 ring-slate-200">
          Mã QR trong ảnh chứa: <b>{qr.text}</b>
        </p>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tạm trong bộ nhớ */}
      <img src={preview} alt="Ảnh sẽ được kiểm tra" className="max-h-52 w-full rounded-lg object-contain ring-1 ring-slate-200" />

      <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200">
        Để đọc chữ, <b>ảnh được gửi nguyên</b> cho dịch vụ AI (DeepSeek, máy chủ tại Trung Quốc). Tên, số tài khoản, mã
        OTP hay mã QR trong ảnh <b>không được che</b>. ScamLens VN không lưu ảnh.
      </p>

      <button type="button" onClick={onSend} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white">
        Đồng ý gửi và kiểm tra
      </button>
      {qr?.kind === "link" && (
        <button type="button" onClick={onCheckLinkOnly} className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold">
          Chỉ kiểm tra link, không gửi ảnh
        </button>
      )}
    </div>
  );
}
