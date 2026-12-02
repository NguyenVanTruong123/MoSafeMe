import type { EvidenceLevel, RiskLevel } from "@scamlens/core";

export const RISK_STYLE: Record<RiskLevel, { label: string; badge: string; box: string; dot: string }> = {
  danger: { label: "Nguy hiểm", badge: "bg-red-600 text-white", box: "bg-red-50 ring-red-200", dot: "bg-red-600" },
  caution: { label: "Đáng ngờ", badge: "bg-amber-500 text-white", box: "bg-amber-50 ring-amber-200", dot: "bg-amber-500" },
  // Cố ý không dùng màu xanh lá: "chưa thấy dấu hiệu" không có nghĩa là an toàn.
  no_signal: { label: "Chưa thấy dấu hiệu", badge: "bg-slate-600 text-white", box: "bg-slate-50 ring-slate-200", dot: "bg-slate-400" },
};

export const EVIDENCE_STYLE: Record<EvidenceLevel, { label: string; chip: string }> = {
  verified: { label: "Đã kiểm chứng", chip: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  knowledge: { label: "Theo cảnh báo đã công bố", chip: "bg-blue-50 text-blue-800 ring-blue-200" },
  ai: { label: "AI nhận định", chip: "bg-slate-100 text-slate-700 ring-slate-200" },
};

/** Ngày đăng nguồn dạng "2025-08-01" thành "đăng ngày 01/08/2025". */
function formatPublishedAt(date: string): string {
  return `đăng ngày ${date.split("-").reverse().join("/")}`;
}

/** Hiển thị thời điểm kiểm tra theo giờ Việt Nam; chuỗi không phải ngày giờ thì giữ nguyên. */
export function formatCheckedAt(iso: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return formatPublishedAt(iso);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `kiểm tra lúc ${d.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" })}`;
}
