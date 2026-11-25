/**
 * Quyết định một địa chỉ IP có được phép kết nối tới không (chống SSRF). Chỉ cho địa chỉ
 * công khai; chuỗi không phải IP hợp lệ bị coi là không được phép.
 */

/** [địa chỉ đầu dải, số bit tiền tố] của các dải IPv4 nội bộ, đặc biệt hoặc dành riêng. */
const BLOCKED_V4: ReadonlyArray<readonly [string, number]> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
];

function parseV4(address: string): number | null {
  const parts = address.split(".");
  if (parts.length !== 4 || !parts.every((p) => /^(?:0|[1-9]\d{0,2})$/.test(p) && Number(p) <= 255)) return null;
  return parts.reduce((total, p) => total * 256 + Number(p), 0);
}

function isPublicV4(value: number): boolean {
  return !BLOCKED_V4.some(([start, bits]) => {
    const size = 2 ** (32 - bits);
    const first = parseV4(start) ?? 0;
    return value >= first && value < first + size;
  });
}

/**
 * IPv6: chỉ cho dải unicast toàn cầu 2000::/3, trừ các dải chuyển đổi và tài liệu.
 * Nhờ vậy ::1, fc00::/7, fe80::/10, ::ffff:127.0.0.1, 64:ff9b::/96 đều bị chặn.
 */
function isPublicV6(address: string): boolean {
  if (!/^[0-9a-f:.]+$/i.test(address)) return false;
  const [head = "", second = ""] = address.split(":");
  const first = Number.parseInt(head, 16);
  if (!Number.isInteger(first) || first < 0x2000 || first > 0x3fff) return false;
  const next = second === "" ? 0 : Number.parseInt(second, 16);
  if (first === 0x2001 && (next < 0x0200 || next === 0x0db8)) return false;
  if (first === 0x2002) return false;
  return !(first === 0x3fff && next < 0x1000);
}

export function isPublicAddress(address: string): boolean {
  const v4 = parseV4(address);
  if (v4 !== null) return isPublicV4(v4);
  return address.includes(":") && isPublicV6(address);
}
