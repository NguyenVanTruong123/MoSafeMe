/**
 * Chuẩn hoá ký tự giả dạng (homoglyph) và kiểm tra pha trộn bảng chữ cái.
 *
 * Lưu ý: Đây chỉ là tập con của Unicode TR39 (chủ yếu Cyrillic, Greek,
 * dấu tiếng Việt và một số tổ hợp ASCII dễ nhầm phổ biến), không đầy đủ
 * toàn bộ bảng confusables của Unicode.
 */

const CONFUSABLE_MAP: Record<string, string> = {
  // Cyrillic giống Latin
  "\u0430": "a", // а
  "\u0435": "e", // е
  "\u043e": "o", // о
  "\u0440": "p", // р
  "\u0441": "c", // с
  "\u0443": "y", // у
  "\u0445": "x", // х
  "\u0456": "i", // і
  "\u0458": "j", // ј
  "\u0455": "s", // ѕ
  "\u04bb": "h", // һ
  "\u0501": "d", // ԁ
  "\u04cf": "l", // ӏ
  "\u051b": "q", // ԛ
  "\u051d": "w", // ԝ
  "\u0475": "v", // ѵ

  // Greek giống Latin
  "\u03bf": "o", // ο
  "\u03b1": "a", // α
  "\u03bd": "v", // ν
  "\u03c1": "p", // ρ
  "\u03c4": "t", // τ
  "\u03b9": "i", // ι
  "\u03ba": "k", // κ
  "\u03b5": "e", // ε
  "\u03b7": "n", // η
  "\u03c5": "u", // υ
  "\u03c7": "x", // χ
  "\u03f2": "c", // ϲ
  "\u03f3": "j", // ϳ
};

const LATIN_RE = /\p{Script=Latin}/u;
const CYRILLIC_RE = /\p{Script=Cyrillic}/u;
const GREEK_RE = /\p{Script=Greek}/u;

/**
 * Đưa nhãn tên miền (Unicode, chữ thường) về "bộ xương" Latin để so sánh giả mạo.
 * Tập con của Unicode TR39, không đầy đủ.
 */
export function toSkeleton(label: string): string {
  const base = label
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");

  let mapped = "";
  for (const ch of base) {
    mapped += CONFUSABLE_MAP[ch] ?? ch;
  }

  return mapped
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/rn/g, "m")
    .replace(/vv/g, "w");
}

/**
 * Trả về true nếu một nhãn chứa đồng thời chữ Latin và chữ Cyrillic hoặc Greek.
 */
export function hasMixedScripts(label: string): boolean {
  return LATIN_RE.test(label) && (CYRILLIC_RE.test(label) || GREEK_RE.test(label));
}
