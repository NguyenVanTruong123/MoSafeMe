import { KNOWLEDGE_BASE, type PaymentQr } from "@scamlens/core";

/** Mục "Mã QR giả" trong kho tri thức: nguồn cho lời khuyên bên dưới. */
const QR_KNOWLEDGE = KNOWLEDGE_BASE.find((e) => e.id === "KB-12");

function formatAmount(amount: string): string {
  const value = Number(amount);
  return Number.isFinite(value) ? `${value.toLocaleString("vi-VN")} đồng` : amount;
}

/** Thông tin đọc được từ mã chuyển tiền. Phân tích ngay trên máy, không gửi đi đâu. */
export function PaymentQrPanel({ payment }: { payment: PaymentQr }) {
  const rows: Array<[string, string]> = [
    ["Ngân hàng", payment.bankName ?? `Không rõ (mã ${payment.bankBin})`],
    [payment.toCard ? "Số thẻ nhận" : "Tài khoản nhận", payment.accountNumber],
    ["Số tiền", payment.amount ? formatAmount(payment.amount) : "Chưa điền sẵn"],
    ["Nội dung", payment.purpose ?? "Không có"],
  ];
  if (payment.merchantName) rows.push(["Tên ghi trong mã", `${payment.merchantName} (người tạo mã tự điền)`]);
  const source = QR_KNOWLEDGE?.sources[0];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-semibold">Mã chuyển tiền (VietQR)</p>
      <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
        Quét mã này là <b>chuyển tiền đi</b> tới tài khoản dưới đây, <b>không phải nhận tiền</b>.
      </p>
      {!payment.checksumOk && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">
          Mã kiểm tra trong QR không khớp: mã có thể bị lỗi hoặc đã bị sửa.
        </p>
      )}
      <dl className="flex flex-col gap-1.5 rounded-xl border border-slate-200 p-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="shrink-0 text-slate-500">{label}</dt>
            <dd className="text-right font-medium break-all">{value}</dd>
          </div>
        ))}
      </dl>
      {QR_KNOWLEDGE && (
        <section>
          <h3 className="mb-2 text-sm font-semibold">Nên làm</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {QR_KNOWLEDGE.actions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          {source && (
            <p className="mt-2 text-xs text-slate-500">
              Theo cảnh báo của{" "}
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline">
                {source.publisher}
              </a>
            </p>
          )}
        </section>
      )}
      <p className="text-xs text-slate-500">
        Mã được đọc ngay trên máy bạn, thông tin này không gửi đi đâu. ScamLens VN không biết chủ tài khoản là ai.
      </p>
    </div>
  );
}
