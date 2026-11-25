/**
 * Làm sạch văn bản trước khi bóc tách: gỡ các kiểu viết né bộ lọc (ký tự ẩn, "[.]",
 * "(chấm)", tên miền bị tách rời, số viết bằng chữ). Bản đã làm sạch là bản được
 * che dữ liệu, gửi cho AI và đối chiếu trích dẫn.
 */

export type ObfuscationKind =
  /** Ký tự không nhìn thấy chen giữa chữ hoặc số. */
  | "hidden_characters"
  /** Tên miền viết biến dạng: "[.]", "(chấm)", dấu chấm lạ, chèn khoảng trắng, "hxxp". */
  | "disguised_link"
  /** Dãy số dài viết bằng chữ. */
  | "spelled_number";

export type NormalizedContent = {
  text: string;
  tricks: ObfuscationKind[];
};

// Ký tự vô hình và ký tự điều khiển hướng chữ. ‍ xử lý riêng vì dùng để ghép emoji.
const INVISIBLE = /[­᠎​‌‎‏‪-‮⁠-⁤⁦-⁩﻿]/gu;
const JOINER_IN_WORD = /(?<=[\p{L}\p{N}.])‍(?=[\p{L}\p{N}.])/gu;
const INVISIBLE_IN_WORD =
  /[A-Za-z0-9.][­᠎​-‏‪-‮⁠-⁤⁦-⁩﻿]+(?=[A-Za-z0-9.])/u;

/** Chữ, số và dấu toàn chiều rộng (ｍｏｍｏ．ｖｎ). Chỉ đổi khi đứng trong cụm giống tên miền. */
const FULLWIDTH_RUN = /[０-９Ａ-Ｚａ-ｚ]+/gu;
const ODD_DOT = /(?<=[A-Za-z0-9-])[。．｡․](?=[A-Za-z0-9])/gu;
const BRACKET_DOT = /(?<=[A-Za-z0-9-])[ \t]?(?:\[\.\]|\(\.\)|\{\.\}|\[(?:dot|chấm)\]|\((?:dot|chấm)\))[ \t]?(?=[A-Za-z0-9])/giu;
const HXXP = /(?<![A-Za-z])hxxp(s?):\/\//giu;

/** Đuôi hay bị lạm dụng: câu thường hiếm khi tình cờ tạo ra chúng. */
const ABUSED_TLDS = "top|xyz|vip|icu|shop|click|cc|tk|online|site|cyou|sbs|cfd";
const COMMON_TLDS = `${ABUSED_TLDS}|com|vn|net|org|info`;
const LABEL_BEFORE = String.raw`(?<![\p{L}\p{N}-])([A-Za-z0-9-]{2,})`;
const END = String.raw`(?![\p{L}\p{N}-])`;
// "momo-vn . top", "momo chấm vn": có khoảng trắng trước dấu chấm là bất thường.
const SPACED_DOT = new RegExp(
  String.raw`${LABEL_BEFORE}(?:[ \t]+\.[ \t]*|[ \t]+chấm[ \t]+)(${COMMON_TLDS})${END}`,
  "gu",
);
const SPACED_WWW = /(?<![\p{L}\p{N}])(www)(?:[ \t]+\.[ \t]*|[ \t]*\.[ \t]+)(?=[A-Za-z0-9])/giu;
// "momo-vn.\ntop" hoặc "momo-vn. top": dễ trùng câu thường nên chỉ nối với đuôi hay bị lạm dụng.
const SPLIT_AFTER_DOT = new RegExp(String.raw`${LABEL_BEFORE}\.\s+(${ABUSED_TLDS})${END}`, "gu");

const DIGIT_WORDS: Record<string, string> = {
  không: "0",
  một: "1",
  mốt: "1",
  hai: "2",
  ba: "3",
  bốn: "4",
  tư: "4",
  năm: "5",
  lăm: "5",
  sáu: "6",
  bảy: "7",
  tám: "8",
  chín: "9",
};
/** Ít hơn số này thì coi là lời nói bình thường ("một hai ba nào"). */
const MIN_SPELLED_DIGITS = 8;
const DIGIT_WORD = `(?:${Object.keys(DIGIT_WORDS).join("|")})`;
const SPELLED_NUMBER = new RegExp(
  String.raw`(?<!\p{L})${DIGIT_WORD}(?:[ \t,.-]+${DIGIT_WORD}){${MIN_SPELLED_DIGITS - 1},}(?!\p{L})`,
  "giu",
);

function toHalfWidth(s: string): string {
  return [...s].map((c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).join("");
}

/** Lặp tới khi không đổi, để xử lý tên miền nhiều đoạn ("www . momo . vn"). */
function replaceRepeatedly(text: string, pattern: RegExp, replacement: string): string {
  let current = text;
  for (let i = 0; i < 5; i++) {
    const next = current.replace(pattern, replacement);
    if (next === current) break;
    current = next;
  }
  return current;
}

export function normalizeContent(input: string): NormalizedContent {
  const tricks = new Set<ObfuscationKind>();
  let text = input.normalize("NFC");

  if (INVISIBLE_IN_WORD.test(text)) tricks.add("hidden_characters");
  text = text.replace(INVISIBLE, "").replace(JOINER_IN_WORD, "");

  const beforeLinks = text;
  text = text.replace(FULLWIDTH_RUN, toHalfWidth);
  text = replaceRepeatedly(text, ODD_DOT, ".");
  text = replaceRepeatedly(text, BRACKET_DOT, ".");
  text = text.replace(HXXP, "http$1://");
  text = text.replace(SPACED_WWW, "$1.");
  text = replaceRepeatedly(text, SPACED_DOT, "$1.$2");
  text = replaceRepeatedly(text, SPLIT_AFTER_DOT, "$1.$2");
  if (text !== beforeLinks) tricks.add("disguised_link");

  text = text.replace(SPELLED_NUMBER, (m) => {
    tricks.add("spelled_number");
    return m
      .toLocaleLowerCase("vi")
      .split(/[ \t,.-]+/)
      .map((word) => DIGIT_WORDS[word] ?? word)
      .join("");
  });

  return { text, tricks: [...tricks] };
}
