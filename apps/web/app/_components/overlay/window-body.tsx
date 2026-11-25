import type { Evidence, PaymentQr, QrContent } from "@scamlens/core";
import type { AnalyzeResponse } from "@/lib/api-contract";
import { ImageConsentPanel } from "../image-consent-panel";
import { PaymentQrPanel } from "../payment-qr-panel";
import { EvidenceList, ResultPanel } from "../result-panel";

export type WindowStatus =
  | { kind: "loading"; label: string; evidence: Evidence[] }
  | { kind: "consent"; preview: string; qr: QrContent | null; onSend: () => void; onCheckLinkOnly: () => void }
  | { kind: "error"; message: string; sessionLimit: boolean; retry: () => void }
  | { kind: "done"; response: AnalyzeResponse; text: string; image: { payment: PaymentQr | null } | null };

type Props = { status: WindowStatus; onRestartSession: (retry: () => void) => void };

export function WindowBody({ status, onRestartSession }: Props) {
  switch (status.kind) {
    case "loading":
      return (
        <div className="flex flex-col gap-3" role="status">
          <div className="h-6 w-32 animate-pulse rounded-full bg-slate-200" />
          <div className="h-2 w-full animate-pulse rounded-full bg-slate-100" />
          <div className="h-16 w-full animate-pulse rounded-lg bg-slate-100" />
          <p className="text-sm text-slate-500">
            {status.evidence.length > 0 ? "Đã có kết quả kiểm tra bước đầu, đang phân tích tiếp…" : status.label}
          </p>
          {status.evidence.length > 0 && <EvidenceList evidence={status.evidence} />}
        </div>
      );
    case "consent":
      return <ImageConsentPanel {...status} />;
    case "error":
      return (
        <div className="flex flex-col gap-3">
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200" role="alert">
            {status.message}
          </div>
          {status.sessionLimit && (
            <button
              type="button"
              onClick={() => onRestartSession(status.retry)}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Bắt đầu phiên mới
            </button>
          )}
        </div>
      );
    case "done":
      return (
        <div className="flex flex-col gap-4">
          {status.image && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200">
              Kết quả dựa trên <b>chữ AI đọc từ ảnh</b>, có thể đọc sai. Đối chiếu ở mục “Đoạn đã kiểm tra” phía dưới.
              Ảnh chụp không cho biết địa chỉ thật nằm sau chữ bấm được.
            </p>
          )}
          <ResultPanel analyzedText={status.text} response={status.response} />
          {status.image?.payment && <PaymentQrPanel payment={status.image.payment} />}
        </div>
      );
  }
}
