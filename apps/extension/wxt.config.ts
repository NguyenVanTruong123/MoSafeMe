import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";
import { shadowCss } from "./postcss-shadow";

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** Giao diện dùng chung nằm ở trang web; "@/..." trỏ về đó, riêng phần phụ thuộc nền tảng thì thay. */
const WEB = fromHere("../web");
const PLATFORM = fromHere("./lib/platform.ts");

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  hooks: {
    // WXT luôn đặt "@" là thư mục tiện ích; đổi sang trang web để dùng chung giao diện.
    "config:resolved": (wxt) => {
      wxt.config.alias["@"] = WEB;
    },
  },
  manifest: {
    name: "ScamLens VN",
    description: "Bôi đen một đoạn tin nhắn hay bài đăng để kiểm tra dấu hiệu lừa đảo, kèm bằng chứng.",
    // Cần quyền mọi trang để hiện khiên khi bôi đen và chụp vùng đang xem. Chỉ gửi đi khi người dùng bấm.
    host_permissions: ["<all_urls>"],
    action: { default_title: "ScamLens VN" },
  },
  vite: () => ({
    plugins: [
      tailwindcss(),
      {
        name: "scamlens-platform",
        enforce: "pre" as const,
        resolveId(id: string) {
          const normalized = id.replaceAll("\\", "/");
          return /(^@\/lib\/platform|apps\/web\/lib\/platform(\.ts)?)$/.test(normalized) ? PLATFORM : null;
        },
      },
    ],
    css: { postcss: { plugins: [shadowCss()] } },
  }),
});
