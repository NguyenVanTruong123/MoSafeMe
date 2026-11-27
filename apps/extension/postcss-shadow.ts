/**
 * Chỉnh CSS của Tailwind để chạy được trong Shadow DOM trên trang bất kỳ:
 * - `rem` đổi sang `px`, vì cỡ chữ gốc của mỗi trang web một khác.
 * - `@property` không có tác dụng trong Shadow DOM, nên khai báo giá trị ban đầu như biến thường.
 */
const PX_PER_REM = 16;

type Declaration = { prop: string; value: string };
type AtRule = { params: string; walkDecls: (name: string, callback: (decl: Declaration) => void) => void };
type Root = {
  walkDecls: (callback: (decl: Declaration) => void) => void;
  walkAtRules: (name: string, callback: (rule: AtRule) => void) => void;
  prepend: (css: string) => void;
};

export function shadowCss() {
  return {
    postcssPlugin: "scamlens-shadow-css",
    OnceExit(root: Root) {
      root.walkDecls((decl) => {
        if (decl.value.includes("rem")) {
          decl.value = decl.value.replace(/(-?\d*\.?\d+)rem\b/g, (_, n: string) => `${Number(n) * PX_PER_REM}px`);
        }
      });
      const initial: string[] = [];
      root.walkAtRules("property", (rule) => {
        rule.walkDecls("initial-value", (decl) => {
          initial.push(`${rule.params}: ${decl.value};`);
        });
      });
      if (initial.length === 0) return;
      // Phải nằm trong lớp thấp nhất: CSS ngoài mọi @layer sẽ đè lên các lớp tiện ích của Tailwind,
      // làm mất đổ bóng, viền và căn giữa.
      root.prepend(`@layer properties { *, ::before, ::after, ::backdrop { ${initial.join(" ")} } }\n`);
    },
  };
}
