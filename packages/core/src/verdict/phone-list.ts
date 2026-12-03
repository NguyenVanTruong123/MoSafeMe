import { z } from "zod";
import { SourceSchema } from "../schema";

/** Danh sách số điện thoại đã bị cảnh báo. Không khớp thì không kết luận gì. */
export const WarnedPhoneSchema = z.object({
  /** Số chuẩn hoá: 0xxxxxxxxx, hoặc +mã nước với số nước ngoài. */
  number: z.string().regex(/^(?:0\d{9,10}|\+\d{8,15}|1[89]00\d{4,6})$/),
  reason: z.string().min(1),
  source: SourceSchema,
  listedAt: z.iso.date(),
  /** Quá ngày này chưa xét lại thì bỏ, vì số có thể đã đổi chủ. */
  reviewBy: z.iso.date(),
});
export const WarnedPhoneListSchema = z.object({
  isDemo: z.boolean(),
  entries: z.array(WarnedPhoneSchema),
});
export type WarnedPhoneList = z.infer<typeof WarnedPhoneListSchema>;
export type WarnedPhone = z.infer<typeof WarnedPhoneSchema>;

/** Khớp đúng cả số và mục còn hạn (luật N3). */
export function findWarnedPhone(number: string, list: WarnedPhoneList, checkedAt: string): WarnedPhone | null {
  const today = checkedAt.slice(0, 10);
  return list.entries.find((e) => e.number === number && today <= e.reviewBy) ?? null;
}

/**
 * DỮ LIỆU MINH HOẠ, không phải cảnh báo thật. Số bắt đầu bằng 0123 (đầu số cũ đã thôi dùng từ 2018)
 * để không trùng thuê bao thật. Khi triển khai, thay bằng dữ liệu được phép dùng, giữ nguyên cấu trúc.
 */
export const DEMO_WARNED_PHONES: WarnedPhoneList = {
  isDemo: true,
  entries: [
    {
      number: "0123456781",
      reason: "nhiều người báo bị nhắn tin, gọi điện đòi chuyển tiền gấp",
      source: { name: "Dữ liệu minh hoạ" },
      listedAt: "2026-12-01",
      reviewBy: "2027-06-01",
    },
    {
      number: "0123456782",
      reason: "giả nhân viên ngân hàng xin mã OTP",
      source: { name: "Dữ liệu minh hoạ" },
      listedAt: "2026-12-01",
      reviewBy: "2027-06-01",
    },
  ],
};
