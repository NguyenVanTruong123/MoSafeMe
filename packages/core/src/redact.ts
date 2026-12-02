/**
 * Che dữ liệu nhạy cảm trước khi gửi văn bản cho LLM.
 *
 * Lưu ý khi dùng: AI chỉ thấy bản đã che, nên trích dẫn của AI phải được kiểm tra
 * với chính bản đã che (truyền `RedactionResult.text` vào `finalizeAnalysis`).
 *
 * Thứ tự che có chủ đích: chuỗi dài và đặc trưng trước (số thẻ), rồi tới các loại
 * dựa vào từ khoá, cuối cùng che mọi dãy số dài còn sót để không lọt dữ liệu.
 */

export type RedactionKind = "card" | "national_id" | "phone" | "otp" | "bank_account" | "long_number";

export const REDACTION_LABELS: Record<RedactionKind, string> = {
  card: "[SỐ THẺ]",
  national_id: "[SỐ CCCD]",
  phone: "[SỐ ĐIỆN THOẠI]",
  otp: "[MÃ OTP]",
  bank_account: "[SỐ TÀI KHOẢN]",
  long_number: "[DÃY SỐ]",
};

export type RedactionResult = {
  text: string;
  counts: Record<RedactionKind, number>;
};

type Counts = Record<RedactionKind, number>;

function emptyCounts(): Counts {
  return { card: 0, national_id: 0, phone: 0, otp: 0, bank_account: 0, long_number: 0 };
}

function digitsOf(s: string): string {
  return s.replace(/\D/g, "");
}

/** Thuật toán Luhn: lọc các dãy số trông như số thẻ nhưng không phải. */
export function passesLuhn(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return digits.length > 0 && sum % 10 === 0;
}

// Ranh giới số: không có chữ số liền trước/sau (dùng lookaround thay \b vì \b không hiểu tiếng Việt).
const CARD = /(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g;
const ID_KEYWORD = /((?:cccd|cmnd|căn cước(?: công dân)?|chứng minh(?: nhân dân| thư)?|số định danh)[^\d\n]{0,20})(\d{9}|\d{12})(?!\d)/giu;
const CCCD_BARE = /(?<!\d)0\d{11}(?!\d)/g;
// Di động 0[35789]xxxxxxxx hoặc +84/84; cố định 02xxxxxxxxx. Cho phép dấu cách, chấm, gạch giữa các nhóm.
const PHONE = /(?<![\d+])(?:\+?84|0)(?:[ .-]?\d){9,10}(?!\d)/g;
// Từ khoá phải đứng đầu từ (không có chữ cái liền trước), tránh khớp nhầm "barcode", "ntk".
const OTP_AFTER_KEYWORD =
  /((?<!\p{L})(?:otp|mã xác (?:thực|nhận|minh)|mã bảo mật|mã kích hoạt|mã giao dịch|verification code|code)[^\d\n]{0,20})(\d(?:[ .-]?\d){3,7})(?!\d)/giu;
const OTP_BEFORE_KEYWORD = /(?<!\d)(\d{4,8})(?!\d)(\s*(?:là\s*)?(?:mã\s*)?otp(?!\p{L}))/giu;
// Số tiền ("2.000.000", "500000 đồng") không phải số tài khoản: không nhận dấu chấm làm
// dấu phân cách, và bỏ qua dãy số có đơn vị tiền theo sau.
const MONEY_UNIT = String.raw`(?!\s*(?:₫|(?:đ|vnđ|vnd|đồng|k|nghìn|ngàn|triệu|tr)(?!\p{L})))`;
const ACCOUNT_KEYWORD = new RegExp(
  String.raw`((?<!\p{L})(?:stk|số tài khoản|số tk|tài khoản số|tài khoản|tk|account(?: number)?)[^\d\n]{0,15})(\d(?:[ -]?\d){5,18})(?!\d)` +
    MONEY_UNIT,
  "giu",
);
// Dãy số đứng cạnh tên ngân hàng là số tài khoản, dù không có chữ "stk".
const BANK_NAME = String.raw`(?<!\p{L})(?:mb ?bank|mb|vcb|vietcombank|techcombank|tcb|bidv|vietinbank|agribank|acb|sacombank|vpbank|tpbank|vib|shb|hdbank|msb|ocb|seabank|eximbank|ncb)(?!\p{L})`;
const ACCOUNT_DIGITS = String.raw`(?<!\d)(?!1[89]00)(\d(?:[ -]?\d){5,18})(?!\d)`;
const ACCOUNT_AFTER_BANK = new RegExp(
  String.raw`(${BANK_NAME}[^\d\n]{0,15})${ACCOUNT_DIGITS}${MONEY_UNIT}`,
  "giu",
);
const ACCOUNT_BEFORE_BANK = new RegExp(
  String.raw`${ACCOUNT_DIGITS}(?=[ \t]*[-,–(]?[ \t]*(?:(?:tại )?ngân hàng )?${BANK_NAME})`,
  "giu",
);
const LONG_NUMBER = new RegExp(String.raw`(?<!\d)\d{9,}(?!\d)` + MONEY_UNIT, "gu");

/** Tổng đài 1800/1900 là số công khai, giữ lại vì là thông tin hữu ích khi kiểm tra. */
const HOTLINE = /^1[89]00\d{4,6}$/;

function isPhoneDigits(d: string): boolean {
  const local = d.startsWith("84") ? `0${d.slice(2)}` : d;
  if (local.length === 10) return /^0[35789]\d{8}$/.test(local);
  if (local.length === 11) return /^02\d{9}$/.test(local);
  return false;
}

/** Che dữ liệu nhạy cảm, trả về văn bản đã che và số lượng mỗi loại. */
export function redactSensitive(input: string): RedactionResult {
  const counts = emptyCounts();
  let text = input;

  text = text.replace(CARD, (m) => {
    const d = digitsOf(m);
    if (d.length < 13 || !passesLuhn(d)) return m;
    counts.card++;
    return REDACTION_LABELS.card;
  });

  text = text.replace(ID_KEYWORD, (_m, prefix: string) => {
    counts.national_id++;
    return `${prefix}${REDACTION_LABELS.national_id}`;
  });

  text = text.replace(PHONE, (m) => {
    if (!isPhoneDigits(digitsOf(m))) return m;
    counts.phone++;
    return REDACTION_LABELS.phone;
  });

  text = text.replace(OTP_AFTER_KEYWORD, (_m, prefix: string) => {
    counts.otp++;
    return `${prefix}${REDACTION_LABELS.otp}`;
  });
  text = text.replace(OTP_BEFORE_KEYWORD, (_m, _code: string, suffix: string) => {
    counts.otp++;
    return `${REDACTION_LABELS.otp}${suffix}`;
  });

  text = text.replace(ACCOUNT_KEYWORD, (_m, prefix: string) => {
    counts.bank_account++;
    return `${prefix}${REDACTION_LABELS.bank_account}`;
  });

  text = text.replace(ACCOUNT_AFTER_BANK, (_m, prefix: string) => {
    counts.bank_account++;
    return `${prefix}${REDACTION_LABELS.bank_account}`;
  });
  text = text.replace(ACCOUNT_BEFORE_BANK, () => {
    counts.bank_account++;
    return REDACTION_LABELS.bank_account;
  });

  // CCCD trần (12 số bắt đầu bằng 0) che sau số tài khoản: dãy số đứng sau "STK" hay cạnh tên ngân hàng
  // là số tài khoản, không phải CCCD.
  text = text.replace(CCCD_BARE, () => {
    counts.national_id++;
    return REDACTION_LABELS.national_id;
  });

  text = text.replace(LONG_NUMBER, (m) => {
    if (HOTLINE.test(m)) return m;
    counts.long_number++;
    return REDACTION_LABELS.long_number;
  });

  return { text, counts };
}

/** Tổng số chỗ đã che, để hiển thị cho người dùng ("Đã che 3 thông tin nhạy cảm"). */
export function totalRedactions(counts: Record<RedactionKind, number>): number {
  return Object.values(counts).reduce((a, b) => a + b, 0);
}
