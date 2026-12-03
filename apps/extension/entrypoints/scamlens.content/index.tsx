import { createRoot } from "react-dom/client";
import { createShadowRootUi } from "wxt/utils/content-script-ui/shadow-root";
import { defineContentScript } from "wxt/utils/define-content-script";
import { ScamLensOverlay } from "@/app/_components/overlay/scamlens-overlay";
import { MOSAFEME_PAGE_ATTR, SCAMLENS_UI_ATTR } from "@/app/_components/overlay/selection";
// Nhúng CSS vào mã: tải file riêng bị một số trang (ví dụ YouTube) chặn.
import styles from "./style.css?inline";

/** Phím gõ trong cửa sổ MoSafeMe không được lọt ra trang (kẻo kích hoạt phím tắt của trang). */
function keepKeysInside(root: ShadowRoot): void {
  for (const type of ["keydown", "keyup", "keypress"] as const) {
    root.addEventListener(type, (event) => {
      const { altKey, key } = event as KeyboardEvent;
      // Alt+A và Esc vẫn đi tiếp tới nơi xử lý của MoSafeMe.
      if (!altKey && key !== "Alt" && key !== "Escape") event.stopPropagation();
    });
  }
}

export default defineContentScript({
  matches: ["<all_urls>"],
  cssInjectionMode: "manual",
  async main(context) {
    // Trang demo MoSafeMe đã có sẵn MoSafeMe: chạy thêm tiện ích thì hai khung chụp chồng nhau.
    if (document.documentElement.hasAttribute(MOSAFEME_PAGE_ATTR)) return;
    const ui = await createShadowRootUi(context, {
      name: "scamlens-ui",
      css: styles,
      position: "overlay",
      anchor: "html",
      zIndex: 2147483647,
      onMount(container, shadow, host) {
        // Nhờ thuộc tính này, thao tác trong cửa sổ không bị coi là bôi đen chữ trên trang.
        host.setAttribute(SCAMLENS_UI_ATTR, "");
        keepKeysInside(shadow);
        // Lớp bọc mang phông chữ và màu mặc định, không phụ thuộc trang đang xem.
        const wrapper = document.createElement("div");
        wrapper.className = "scamlens-root";
        container.append(wrapper);
        const root = createRoot(wrapper);
        root.render(<ScamLensOverlay>{null}</ScamLensOverlay>);
        return root;
      },
      onRemove: (root) => root?.unmount(),
    });
    ui.mount();
  },
});
