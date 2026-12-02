import { z } from "zod";
import { SourceSchema, type Evidence } from "./schema";
import { BANK_NAMES } from "./vietqr";

/**
 * So số tài khoản nhận tiền với danh sách tài khoản đã bị cảnh báo.
 * Danh sách chỉ dùng để cảnh báo mục khớp: không khớp thì không kết luận gì (không phải "an toàn").
 */

export const WarnedAccountSchema = z.object({
  bankBin: z.string().regex(/^\d{6}$/),
  accountNumber: z.string().regex(/^[0-9A-Z]{6,19}$/),
  reason: z.string().min(1),
  source: SourceSchema,
  /** Ngày đưa vào danh sách (YYYY-MM-DD). */
  listedAt: z.iso.date(),
  /** Quá ngày này mà chưa xét lại thì không dùng nữa, vì số tài khoản có thể đã đổi chủ. */
  reviewBy: z.iso.date(),
});
export type WarnedAccount = z.infer<typeof WarnedAccountSchema>;

export const WarnedAccountListSchema = z.object({
  /** true: dữ liệu minh hoạ, giao diện phải ghi rõ. */
  isDemo: z.boolean(),
  entries: z.array(WarnedAccountSchema),
});
export type WarnedAccountList = z.infer<typeof WarnedAccountListSchema>;

export type AccountQuery = {
  accountNumber: string;
  /** Mã ngân hàng, nếu biết (từ mã QR hoặc tên ngân hàng trong chữ). */
  bankBin?: string | undefined;
};

/** Bỏ khoảng trắng, dấu chấm, gạch ngang mà người ta hay chèn vào số tài khoản. */
function normalizeAccountNumber(raw: string): string {
  return raw.replace(/[\s.-]/g, "").toUpperCase();
}

/** Chỉ để lộ 4 ký tự cuối khi hiển thị. */
export function maskAccountNumber(raw: string): string {
  return `••••${normalizeAccountNumber(raw).slice(-4)}`;
}

/**
 * Trả về bằng chứng nếu tài khoản có trong danh sách và mục đó còn hạn.
 * - Khớp cả ngân hàng và số: bằng chứng mạnh.
 * - Không biết ngân hàng, chỉ khớp số: bằng chứng phụ (có thể trùng số ở ngân hàng khác).
 * - Biết ngân hàng mà khác: không tính.
 */
export function checkWarnedAccount(query: AccountQuery, list: WarnedAccountList, checkedAt: string): Evidence | null {
  const number = normalizeAccountNumber(query.accountNumber);
  const today = checkedAt.slice(0, 10);
  const entry = list.entries.find(
    (e) =>
      e.accountNumber === number &&
      (query.bankBin === undefined || query.bankBin === e.bankBin) &&
      today <= e.reviewBy,
  );
  if (!entry) return null;

  const bank = BANK_NAMES[entry.bankBin] ?? entry.bankBin;
  const account = `Tài khoản ${maskAccountNumber(number)}`;
  const demoNote = list.isDemo ? " (dữ liệu minh hoạ)" : "";
  const exact = query.bankBin !== undefined;
  const reason = exact
    ? `${account} tại ${bank} có trong danh sách cảnh báo: ${entry.reason}${demoNote}.`
    : `${account} trùng số với một tài khoản ${bank} trong danh sách cảnh báo, nhưng chưa rõ ngân hàng. Hãy kiểm tra lại ngân hàng nhận${demoNote}.`;

  return {
    level: "verified",
    weight: exact ? "strong" : "supporting",
    reason,
    source: { ...entry.source, checkedAt },
  };
}
