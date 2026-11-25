import { extractUrls } from "./url/extract";

/** Phân loại nội dung mã QR và bóc tách mã chuyển tiền VietQR (chuẩn EMVCo). */

const VIETQR_GUID = "A000000727";

/** Mã ngân hàng (BIN) theo danh sách công khai tại api.vietqr.io/v2/banks, lấy ngày 25/11/2026. */
export const BANK_NAMES: Record<string, string> = {
  "970400": "SaigonBank",
  "970403": "Sacombank",
  "970405": "Agribank",
  "970406": "Vikki",
  "970407": "Techcombank",
  "970408": "GPBank",
  "970409": "BacABank",
  "970410": "StandardChartered",
  "970412": "PVcomBank",
  "970414": "MBV",
  "970415": "VietinBank",
  "970416": "ACB",
  "970418": "BIDV",
  "970419": "NCB",
  "970421": "VRB",
  "970422": "MBBank",
  "970423": "TPBank",
  "970424": "ShinhanBank",
  "970425": "ABBANK",
  "970426": "MSB",
  "970427": "VietABank",
  "970428": "NamABank",
  "970429": "SCB",
  "970430": "PGBank",
  "970431": "Eximbank",
  "970432": "VPBank",
  "970433": "VietBank",
  "970434": "IndovinaBank",
  "970436": "Vietcombank",
  "970437": "HDBank",
  "970438": "BaoVietBank",
  "970439": "PublicBank",
  "970440": "SeABank",
  "970441": "VIB",
  "970442": "HongLeong",
  "970443": "SHB",
  "970444": "CBBank",
  "970446": "COOPBANK",
  "970448": "OCB",
  "970449": "LPBank",
  "970452": "KienLongBank",
  "970454": "VietCapitalBank",
  "970457": "Woori",
  "970458": "UnitedOverseas",
  "971005": "ViettelMoney",
  "971011": "VNPTMoney",
  "971025": "MoMo",
  "971101": "ZaloPay",
  "546034": "CAKE",
  "546035": "Ubank",
  "963388": "Timo",
};

export type PaymentQr = {
  bankBin: string;
  /** Null khi mã ngân hàng không có trong danh sách. */
  bankName: string | null;
  /** Số tài khoản hoặc số thẻ nhận tiền. */
  accountNumber: string;
  toCard: boolean;
  amount: string | null;
  merchantName: string | null;
  purpose: string | null;
  /** Mã kiểm tra CRC có khớp nội dung không. */
  checksumOk: boolean;
};

export type QrContent = { kind: "payment"; payment: PaymentQr } | { kind: "link" | "text"; text: string };

/** Tách chuỗi "mã 2 số, độ dài 2 số, giá trị"; null nếu sai khuôn. */
function parseFields(data: string): Map<string, string> | null {
  const fields = new Map<string, string>();
  let at = 0;
  while (at < data.length) {
    const header = data.slice(at, at + 4);
    if (!/^\d{4}$/.test(header)) return null;
    const length = Number(header.slice(2));
    const value = data.slice(at + 4, at + 4 + length);
    if (value.length !== length) return null;
    fields.set(header.slice(0, 2), value);
    at += 4 + length;
  }
  return fields;
}

/** CRC-16/CCITT-FALSE trên byte UTF-8, viết hoa 4 ký tự hex. */
export function qrChecksum(data: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(data)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function parseVietQr(payload: string): PaymentQr | null {
  const fields = parseFields(payload);
  if (!fields || fields.get("00") !== "01") return null;
  for (let tag = 26; tag <= 51; tag++) {
    const template = parseFields(fields.get(String(tag)) ?? "");
    if (template?.get("00") !== VIETQR_GUID) continue;
    const receiver = parseFields(template.get("01") ?? "");
    const bankBin = receiver?.get("00");
    const accountNumber = receiver?.get("01");
    if (!bankBin || !accountNumber) return null;
    const declared = fields.get("63")?.toUpperCase();
    return {
      bankBin,
      bankName: BANK_NAMES[bankBin] ?? null,
      accountNumber,
      toCard: template.get("02") === "QRIBFTTC",
      amount: fields.get("54") ?? null,
      merchantName: fields.get("59") ?? null,
      purpose: parseFields(fields.get("62") ?? "")?.get("08") ?? null,
      // Trường 63 luôn đứng cuối và CRC tính cả "6304".
      checksumOk: payload.slice(-8, -4) === "6304" && declared === qrChecksum(payload.slice(0, -4)),
    };
  }
  return null;
}

export function classifyQr(raw: string): QrContent {
  const text = raw.trim();
  const payment = parseVietQr(text);
  if (payment) return { kind: "payment", payment };
  return { kind: extractUrls(text).length > 0 ? "link" : "text", text };
}
