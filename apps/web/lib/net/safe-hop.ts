import { lookup as dnsLookup } from "node:dns";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import type { LookupFunction } from "node:net";
import { assertAllowedTarget, BlockedTargetError, isPublicAddress, type RequestHop } from "@scamlens/core";

const USER_AGENT = "Mozilla/5.0 (compatible; ScamLensVN-LinkCheck/1.0)";

/**
 * Phân giải tên miền rồi kiểm tra MỌI địa chỉ ngay trong chính lần kết nối: socket chỉ nối tới
 * địa chỉ đã qua kiểm tra, nên đổi DNS giữa chừng (rebinding) không lọt được.
 */
const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 4);
    const [first] = addresses;
    if (!first || !addresses.every((a) => isPublicAddress(a.address))) {
      return callback(new BlockedTargetError(), "", 4);
    }
    if (options.all) return callback(null, addresses);
    callback(null, first.address, first.family);
  });
};

/** Gửi một yêu cầu GET, chỉ đọc mã trạng thái và header "location" rồi cắt kết nối. */
export const requestHop: RequestHop = (url, signal) =>
  new Promise((resolve, reject) => {
    // Địa chỉ viết thẳng bằng IP không đi qua `lookup`, nên phải kiểm tra tại đây.
    const target = assertAllowedTarget(url);
    const send = target.protocol === "https:" ? httpsRequest : httpRequest;
    const req = send(
      target,
      {
        method: "GET",
        lookup: guardedLookup,
        agent: false,
        signal,
        maxHeaderSize: 16 * 1024,
        headers: { "User-Agent": USER_AGENT, Accept: "text/html,*/*;q=0.8" },
      },
      (res) => {
        resolve({ status: res.statusCode ?? 0, location: res.headers.location ?? null });
        res.destroy();
      },
    );
    req.on("error", reject);
    req.end();
  });
