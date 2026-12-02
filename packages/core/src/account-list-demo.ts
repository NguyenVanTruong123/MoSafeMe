import type { WarnedAccountList } from "./account-check";

/**
 * DỮ LIỆU MINH HOẠ, không phải cảnh báo thật. Mọi số tài khoản đều bịa (bắt đầu bằng "0000").
 * Khi triển khai thật, thay bằng dữ liệu được cơ quan chức năng, ngân hàng hoặc đối tác cho phép dùng,
 * giữ nguyên cấu trúc: mỗi mục có nguồn, ngày đưa vào và hạn xét lại.
 */
export const DEMO_WARNED_ACCOUNTS: WarnedAccountList = {
  isDemo: true,
  entries: [
    {
      bankBin: "970436",
      accountNumber: "000011112222",
      reason: "giả danh công an, yêu cầu chuyển tiền để \"tạm giữ\"",
      source: { name: "Dữ liệu minh hoạ" },
      listedAt: "2026-12-01",
      reviewBy: "2027-06-01",
    },
    {
      bankBin: "970422",
      accountNumber: "000033334444",
      reason: "lừa đặt cọc mua hàng rồi không giao",
      source: { name: "Dữ liệu minh hoạ" },
      listedAt: "2026-12-01",
      reviewBy: "2027-06-01",
    },
    {
      bankBin: "970423",
      accountNumber: "000055556666",
      reason: "dụ nạp tiền làm nhiệm vụ nhận hoa hồng",
      source: { name: "Dữ liệu minh hoạ" },
      listedAt: "2026-12-01",
      reviewBy: "2027-06-01",
    },
  ],
};
