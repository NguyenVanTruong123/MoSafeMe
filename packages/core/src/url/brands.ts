// Danh sách cần người duyệt lại trước khi dùng thật; nguồn: trang chính thức của từng đơn vị.

export type Brand = {
  id: string;
  name: string;
  officialDomains: readonly string[];
  keywords: readonly string[];
};

export const BRANDS: readonly Brand[] = [
  { id: "momo", name: "MoMo", officialDomains: ["momo.vn"], keywords: ["momo"] },
  { id: "zalopay", name: "ZaloPay", officialDomains: ["zalopay.vn"], keywords: ["zalopay"] },
  { id: "vnpay", name: "VNPAY", officialDomains: ["vnpay.vn"], keywords: ["vnpay"] },
  {
    id: "vietcombank",
    name: "Vietcombank",
    officialDomains: ["vietcombank.com.vn"],
    keywords: ["vietcombank", "vcb"],
  },
  {
    id: "vietinbank",
    name: "VietinBank",
    officialDomains: ["vietinbank.vn"],
    keywords: ["vietinbank"],
  },
  { id: "bidv", name: "BIDV", officialDomains: ["bidv.com.vn"], keywords: ["bidv"] },
  {
    id: "agribank",
    name: "Agribank",
    officialDomains: ["agribank.com.vn"],
    keywords: ["agribank"],
  },
  {
    id: "techcombank",
    name: "Techcombank",
    officialDomains: ["techcombank.com", "techcombank.com.vn"],
    keywords: ["techcombank"],
  },
  { id: "mbbank", name: "MB Bank", officialDomains: ["mbbank.com.vn"], keywords: ["mbbank"] },
  { id: "tpbank", name: "TPBank", officialDomains: ["tpb.vn"], keywords: ["tpbank"] },
  { id: "vpbank", name: "VPBank", officialDomains: ["vpbank.com.vn"], keywords: ["vpbank"] },
  { id: "acb", name: "ACB", officialDomains: ["acb.com.vn"], keywords: ["acb"] },
  {
    id: "sacombank",
    name: "Sacombank",
    officialDomains: ["sacombank.com.vn"],
    keywords: ["sacombank"],
  },
  { id: "shopee", name: "Shopee", officialDomains: ["shopee.vn"], keywords: ["shopee"] },
  { id: "lazada", name: "Lazada", officialDomains: ["lazada.vn"], keywords: ["lazada"] },
  { id: "tiki", name: "Tiki", officialDomains: ["tiki.vn"], keywords: ["tiki"] },
  { id: "zalo", name: "Zalo", officialDomains: ["zalo.me", "zaloapp.com"], keywords: ["zalo"] },
  {
    id: "facebook",
    name: "Facebook",
    officialDomains: ["facebook.com", "fb.com", "messenger.com"],
    keywords: ["facebook", "messenger"],
  },
  {
    id: "google",
    name: "Google",
    officialDomains: ["google.com", "google.com.vn"],
    keywords: ["google"],
  },
  {
    id: "dichvucong",
    name: "Cổng Dịch vụ công quốc gia",
    officialDomains: ["dichvucong.gov.vn"],
    keywords: ["dichvucong"],
  },
  { id: "evn", name: "EVN", officialDomains: ["evn.com.vn"], keywords: ["evn"] },
];

/**
 * Tìm thương hiệu chính thức khớp với hostname.
 * Chỉ khớp khi hostname trùng hệt hoặc là tên miền con (kết thúc bằng ".domain").
 */
export function findOfficialBrand(hostname: string): Brand | undefined {
  const normalized = hostname.trim().toLowerCase().replace(/\.+$/, "");
  if (normalized.length === 0) return undefined;

  for (const brand of BRANDS) {
    for (const domain of brand.officialDomains) {
      if (normalized === domain || normalized.endsWith(`.${domain}`)) {
        return brand;
      }
    }
  }
  return undefined;
}
