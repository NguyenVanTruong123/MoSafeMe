/**
 * Tìm email, số điện thoại và số tài khoản trong chữ CHƯA che (chạy trên máy chủ, không gửi AI).
 * Chỉ để tra cứu và áp luật; giao diện chỉ hiện bản đã che của số điện thoại và số tài khoản.
 */

const EMAIL_RE = /(?<![\p{L}\p{N}._%+-])[A-Za-z0-9._%+-]+@([\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+)/gu;

/** Hộp thư miễn phí: ai cũng tạo được, tổ chức lớn không dùng để làm việc với khách. */
export const FREE_MAIL_DOMAINS: ReadonlySet<string> = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.com.vn",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "proton.me",
  "protonmail.com",
  "aol.com",
  "mail.com",
  "gmx.com",
  "yandex.com",
]);

export type EmailFound = { address: string; domain: string; free: boolean };

export function findEmails(text: string): EmailFound[] {
  const seen = new Map<string, EmailFound>();
  for (const m of text.matchAll(EMAIL_RE)) {
    const address = m[0].toLowerCase();
    const domain = (m[1] ?? "").toLowerCase().replace(/\.+$/, "");
    if (!domain.includes(".") || seen.has(address)) continue;
    seen.set(address, { address, domain, free: FREE_MAIL_DOMAINS.has(domain) });
  }
  return [...seen.values()];
}

export type PhoneKind = "mobile" | "landline" | "hotline" | "foreign" | "other";
export type PhoneFound = { digits: string; kind: PhoneKind; masked: string };

const PHONE_RE = /(?<![\d+\p{L}])(\+?)(\d(?:[ .-]?\d){7,13})(?![\d\p{L}])/gu;
const MONEY_AFTER = /^\s*(?:₫|(?:đ|vnđ|vnd|đồng|k|nghìn|ngàn|triệu|tr)(?!\p{L}))/iu;

function phoneKind(plus: boolean, digits: string): PhoneKind | null {
  if (plus && !digits.startsWith("84")) return digits.length >= 8 ? "foreign" : null;
  const local = digits.startsWith("84") && (plus || digits.length === 11) ? `0${digits.slice(2)}` : digits;
  if (/^1[89]00\d{4,6}$/.test(local)) return "hotline";
  if (/^0[35789]\d{8}$/.test(local)) return "mobile";
  if (/^02\d{9}$/.test(local)) return "landline";
  if (/^0\d{9}$/.test(local)) return "other";
  return null;
}

/** Chỉ để lộ 3 số cuối. */
export function maskPhone(digits: string): string {
  return `${"•".repeat(Math.max(digits.length - 3, 3))}${digits.slice(-3)}`;
}

export function findPhones(text: string): PhoneFound[] {
  const seen = new Map<string, PhoneFound>();
  for (const m of text.matchAll(PHONE_RE)) {
    const after = text.slice((m.index ?? 0) + m[0].length);
    if (MONEY_AFTER.test(after)) continue;
    const digits = (m[2] ?? "").replace(/\D/g, "");
    const kind = phoneKind(m[1] === "+", digits);
    if (!kind) continue;
    const key = kind === "foreign" ? `+${digits}` : digits.replace(/^84/, "0");
    if (!seen.has(key)) seen.set(key, { digits: key, kind, masked: maskPhone(key) });
  }
  return [...seen.values()];
}

/** Tên hay viết của ngân hàng → mã BIN, để biết số tài khoản thuộc ngân hàng nào. */
const BANK_ALIASES: readonly [RegExp, string][] = [
  [/^(?:vcb|vietcombank)$/i, "970436"],
  [/^(?:tcb|techcombank)$/i, "970407"],
  [/^(?:mb|mb ?bank)$/i, "970422"],
  [/^bidv$/i, "970418"],
  [/^vietinbank$/i, "970415"],
  [/^agribank$/i, "970405"],
  [/^acb$/i, "970416"],
  [/^sacombank$/i, "970403"],
  [/^vpbank$/i, "970432"],
  [/^tpbank$/i, "970423"],
  [/^vib$/i, "970441"],
  [/^shb$/i, "970443"],
  [/^hdbank$/i, "970437"],
  [/^msb$/i, "970426"],
  [/^ocb$/i, "970448"],
  [/^seabank$/i, "970440"],
  [/^eximbank$/i, "970431"],
  [/^ncb$/i, "970419"],
];
const BANK_WORD = String.raw`(?:mb ?bank|mb|vcb|vietcombank|techcombank|tcb|bidv|vietinbank|agribank|acb|sacombank|vpbank|tpbank|vib|shb|hdbank|msb|ocb|seabank|eximbank|ncb)`;
const ACCOUNT_WORD = String.raw`(?:stk|số tài khoản|số tk|tài khoản số|tài khoản|tk|account(?: number)?)`;
const ACCOUNT_RE = new RegExp(
  String.raw`(?<!\p{L})(${ACCOUNT_WORD}|${BANK_WORD})(?!\p{L})([^\d\n]{0,25}?)(\d(?:[ -]?\d){5,18})(?!\d)`,
  "giu",
);
// Số đứng ngay trước tên ngân hàng: "000055556666 TPBank", "123456789 - MB Bank". Bỏ tổng đài 1800/1900.
const ACCOUNT_BEFORE_BANK_RE = new RegExp(
  String.raw`(?<![\d+])(?!1[89]00)(\d(?:[ -]?\d){5,18})(?!\d)(?=[ \t]*[-,–(]?[ \t]*(?:(?:tại )?ngân hàng )?(${BANK_WORD})(?!\p{L}))`,
  "giu",
);
const BANK_IN_TEXT = new RegExp(String.raw`(?<!\p{L})${BANK_WORD}(?!\p{L})`, "giu");

function bankBinOf(word: string): string | undefined {
  const clean = word.trim().toLowerCase();
  return BANK_ALIASES.find(([re]) => re.test(clean))?.[1];
}

export type AccountFound = { accountNumber: string; bankBin?: string | undefined };

/**
 * Số tài khoản đứng sau chữ "STK/tài khoản" hoặc tên ngân hàng. Ngân hàng lấy từ tên đứng gần
 * nhất (trong cùng cụm hoặc ngay sau số), không đoán khi không có.
 */
export function findAccounts(text: string): AccountFound[] {
  const seen = new Map<string, AccountFound>();
  for (const m of text.matchAll(ACCOUNT_RE)) {
    const after = text.slice((m.index ?? 0) + m[0].length);
    if (MONEY_AFTER.test(after)) continue;
    const accountNumber = (m[3] ?? "").replace(/\D/g, "");
    const nearby = `${m[1] ?? ""} ${m[2] ?? ""} ${after.slice(0, 25)}`;
    const bankWord = [...nearby.matchAll(BANK_IN_TEXT)][0]?.[0];
    const bankBin = bankWord ? bankBinOf(bankWord) : undefined;
    const prev = seen.get(accountNumber);
    if (!prev || (!prev.bankBin && bankBin)) seen.set(accountNumber, { accountNumber, bankBin });
  }
  for (const m of text.matchAll(ACCOUNT_BEFORE_BANK_RE)) {
    const accountNumber = (m[1] ?? "").replace(/\D/g, "");
    if (seen.get(accountNumber)?.bankBin) continue;
    seen.set(accountNumber, { accountNumber, bankBin: bankBinOf(m[2] ?? "") });
  }
  return [...seen.values()];
}
