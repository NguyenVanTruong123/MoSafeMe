import type { Evidence, RiskLevel } from "../schema";
import { GOOGLE_ADVISORY_NAME, GOOGLE_ADVISORY_URL } from "../safe-browsing";
import { toSkeleton } from "../url/confusables";
import { BANK_NAMES } from "../vietqr";
import type { AccountFact, AddressFact, EmailFact, Facts, LinkFact, PhoneFact } from "./facts";
import { CONTENT_FACTS, mentionsWarningTalk, type ContentFactCode, type VerifiedLabels } from "./labels";
import type { Basis, CheckGroup, CheckItem, CheckStep, RuleHit } from "./schema";

/**
 * Áp luật theo LUONG_VA_LUAT.md. Mỗi nhánh cho ra các đối tượng, mỗi đối tượng có các bước
 * đã xác minh và các luật đã khớp. `labels` null khi AI lỗi: luật cần AI được bỏ qua.
 */

const RANK: Record<RiskLevel, number> = { no_signal: 0, caution: 1, danger: 2 };
const NO_AI = "Chưa có nhận định của AI.";
const MACHINE_DOMAIN = "MoSafeMe: phân tích địa chỉ";
const MACHINE_REDIRECT = "MoSafeMe: truy cập link để tìm đích";
const LK1_CODES = new Set(["userinfo_at", "mixed_script", "ip_host"]);

function maxLevel(levels: readonly RiskLevel[]): RiskLevel {
  return levels.reduce<RiskLevel>((a, b) => (RANK[b] > RANK[a] ? b : a), "no_signal");
}

function levelOf(hits: readonly RuleHit[]): RiskLevel {
  return maxLevel(hits.map((h) => h.level));
}

function step(label: string, result: string, basis: Basis, flagged: boolean, extra: Partial<CheckStep> = {}): CheckStep {
  return { label, result, basis, flagged, ...extra };
}

function machineSource(name: string, checkedAt: string) {
  return { name, checkedAt };
}

const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Luật N2: trước khi đổi ký tự KHÔNG chứa tên hãng, sau khi đổi (0→o, rn→m…) MỚI chứa. */
export function isSwappedBrand(host: string, brand: string): boolean {
  const b = squash(brand);
  if (b.length < 3) return false;
  const raw = squash(host.split(".").slice(0, -1).join(""));
  return !raw.includes(b) && squash(toSkeleton(raw)).includes(squash(toSkeleton(b)));
}

// ---------- Người nói ----------

type Speaker = {
  /** Tự xưng cơ quan nhà nước, ngân hàng hoặc ví. */
  trusted: boolean;
  government: boolean;
  /** Bài cảnh báo, kể lại, hỏi han (ND0). */
  warning: boolean;
  quote?: string | undefined;
};

function readSpeaker(labels: VerifiedLabels | null, text: string): Speaker {
  if (!labels) return { trusted: false, government: false, warning: false };
  const nc1 = labels.facts.get("NC1");
  const s = labels.speaker;
  const orgSpeaks = s?.role === "to_chuc";
  const trusted =
    (nc1?.orgKind !== undefined && nc1.orgKind !== "khac") ||
    (orgSpeaks && ["ngan_hang", "vi_dien_tu", "co_quan_nha_nuoc"].includes(s.orgType));
  const government = nc1?.orgKind === "co_quan" || (orgSpeaks && s.orgType === "co_quan_nha_nuoc");
  // Bài cảnh báo: AI gắn nhãn, hoặc AI không thấy lời đòi hỏi, doạ dẫm, dụ dỗ nào mà bài có lời cảnh báo.
  const noAsk = ![...labels.facts.keys()].some((c) => /^(TI|BM|HD|AL|DU)/.test(c));
  const warning = labels.facts.has("NC3") || s?.role === "ke_lai" || (noAsk && mentionsWarningTalk(text));
  return { trusted, government, warning, quote: nc1?.quote ?? s?.quote };
}

// ---------- Địa chỉ: dùng chung cho link, trang đang xem, email ----------

type AddressCheck = { hits: RuleHit[]; steps: CheckStep[] };

function googleStep(address: AddressFact): { step: CheckStep; hit: RuleHit | null } {
  const found = address.google.evidence[0];
  const source = { name: GOOGLE_ADVISORY_NAME, url: GOOGLE_ADVISORY_URL };
  if (found) {
    const withSource = { ...source, ...(found.source?.checkedAt ? { checkedAt: found.source.checkedAt } : {}) };
    return {
      step: step("Google Safe Browsing", found.reason, "machine", true, { source: withSource }),
      hit: { code: "N1", level: "danger", reason: found.reason, basis: "machine", source: withSource },
    };
  }
  const result =
    address.google.status === "checked"
      ? `Google chưa ghi nhận ${address.host} là trang nguy hiểm.`
      : "Chưa tra được với Google lúc này.";
  return { step: step("Google Safe Browsing", result, "machine", false), hit: null };
}

function ageStep(address: AddressFact): { step: CheckStep; hit: RuleHit | null } {
  const e = address.newDomain;
  if (!e) {
    return {
      step: step("Tuổi tên miền", "Không thấy tên miền mới đăng ký dưới 30 ngày (một số đuôi như .vn chưa tra được).", "machine", false),
      hit: null,
    };
  }
  const extra = e.source ? { source: e.source } : {};
  return {
    step: step("Tuổi tên miền", e.reason, "machine", true, extra),
    hit: { code: "LK2", level: "caution", reason: e.reason, basis: "machine", ...extra },
  };
}

function structureStep(address: AddressFact, checkedAt: string): { step: CheckStep; hits: RuleHit[] } {
  const bad = address.signals.filter((s) => LK1_CODES.has(s.code));
  const notes = address.signals.filter((s) => !LK1_CODES.has(s.code) && s.code !== "url_shortener");
  const source = machineSource(MACHINE_DOMAIN, checkedAt);
  const hits = bad.map(
    (s): RuleHit => ({ code: "LK1", level: "caution", reason: `${s.detail}.`, basis: "machine", source }),
  );
  const parts = [...bad.map((s) => s.detail), ...notes.map((s) => `Ghi chú: ${s.detail.charAt(0).toLowerCase()}${s.detail.slice(1)}`)];
  const result = parts.length > 0 ? `${parts.join(". ")}.` : "Không thấy dấu @, trộn bảng chữ cái hay số IP.";
  return { step: step("Cấu trúc địa chỉ", result, "machine", bad.length > 0, { source }), hits };
}

function aiDomainStep(
  host: string,
  labels: VerifiedLabels | null,
  fallbackBrand: string,
  checkedAt: string,
  allowMd1: boolean,
): AddressCheck {
  if (!labels) return { hits: [], steps: [step("AI xét mạo danh", NO_AI, "ai", false)] };
  const label = labels.domains.get(host);
  const brand = label?.brand || fallbackBrand;
  const hits: RuleHit[] = [];
  const steps: CheckStep[] = [];

  if (brand && isSwappedBrand(host, brand)) {
    const reason = `Tên miền ${host} tráo chữ để giống "${brand}" (kiểu 0→o, 1→l, rn→m).`;
    const source = machineSource(MACHINE_DOMAIN, checkedAt);
    hits.push({ code: "N2", level: "danger", reason, basis: "machine", source });
    steps.push(step("So chữ dễ nhầm với tên hãng", reason, "machine", true, { source }));
  }

  if (allowMd1 && label?.impersonation) {
    const reason = `AI nhận định tên miền ${host} giả làm ${label.imitated}, không phải trang của bên đó.`;
    hits.push({ code: "MD1", level: "caution", reason, basis: "ai" });
    steps.push(step("AI xét mạo danh", reason, "ai", true));
  } else {
    const result = label
      ? `AI không thấy ${host} bắt chước hãng hay cơ quan nào rõ ràng.`
      : "AI không có nhận định về tên miền này.";
    steps.push(step("AI xét mạo danh", result, "ai", false));
  }
  return { hits, steps };
}

function checkAddressRules(
  address: AddressFact,
  labels: VerifiedLabels | null,
  fallbackBrand: string,
  checkedAt: string,
): AddressCheck {
  const google = googleStep(address);
  const age = ageStep(address);
  const structure = structureStep(address, checkedAt);
  const ai = aiDomainStep(address.host, labels, fallbackBrand, checkedAt, true);
  const hits = [google.hit, ...structure.hits, age.hit, ...ai.hits].filter((h): h is RuleHit => h !== null);
  return { hits, steps: [google.step, age.step, structure.step, ...ai.steps] };
}

// ---------- Nhánh link ----------

function followStep(link: LinkFact, checkedAt: string): { step: CheckStep; hit: RuleHit | null; prefix: string } {
  const source = machineSource(MACHINE_REDIRECT, checkedAt);
  const lk3 = (reason: string): RuleHit => ({ code: "LK3", level: "caution", reason, basis: "machine", source });
  const f = link.follow;
  switch (f.kind) {
    case "moved":
      return { step: step("Tìm đích thật", `Chuyển tới ${f.finalHost}.`, "machine", false, { source }), hit: null, prefix: `Dẫn tới ${f.finalHost}` };
    case "same":
      if (link.shortened) {
        const reason = "Link rút gọn không dẫn ra trang khác (trang trung gian hoặc chuyển bằng JavaScript), không xác minh được đích.";
        return { step: step("Tìm đích thật", reason, "machine", true, { source }), hit: lk3(reason), prefix: "Không xác minh được link rút gọn này dẫn đi đâu" };
      }
      return { step: step("Tìm đích thật", "Không chuyển sang trang khác.", "machine", false, { source }), hit: null, prefix: "" };
    case "blocked": {
      const reason = "Link dẫn tới địa chỉ nội bộ hoặc cổng bất thường nên app dừng, không truy cập tiếp.";
      return { step: step("Tìm đích thật", reason, "machine", true, { source }), hit: lk3(reason), prefix: "Không xác minh được đích" };
    }
    case "too_many": {
      const reason = "Link chuyển hướng quá nhiều lần liên tiếp.";
      return { step: step("Tìm đích thật", reason, "machine", true, { source }), hit: lk3(reason), prefix: "Không xác minh được đích" };
    }
    case "unreachable":
      if (link.shortened) {
        const reason = "Không mở được link rút gọn này nên chưa biết nó dẫn đi đâu.";
        return { step: step("Tìm đích thật", reason, "machine", true, { source }), hit: lk3(reason), prefix: "Không xác minh được link rút gọn này dẫn đi đâu" };
      }
      return { step: step("Tìm đích thật", "Chưa mở được trang này (hết giờ chờ hoặc trang không phản hồi).", "machine", false, { source }), hit: null, prefix: "Chưa mở được trang này" };
    case "not_followed":
      if (link.shortened) {
        const reason = "Link rút gọn chưa được kiểm đích (app chỉ tìm đích cho 3 link).";
        return { step: step("Tìm đích thật", reason, "machine", true), hit: lk3(reason), prefix: "Không xác minh được link rút gọn này dẫn đi đâu" };
      }
      return { step: step("Tìm đích thật", "Chưa kiểm đích (app chỉ tìm đích cho 3 link).", "machine", false), hit: null, prefix: "Chưa kiểm đích" };
  }
}

function summarize(prefix: string, hits: readonly RuleHit[]): string {
  const first = [...hits].sort((a, b) => RANK[b.level] - RANK[a.level])[0];
  const tail = first ? first.reason : "Chưa thấy dấu hiệu.";
  return prefix ? `${prefix}. ${tail}` : tail;
}

function dedupeHits(hits: readonly RuleHit[]): RuleHit[] {
  return [...new Map(hits.map((h) => [`${h.code}|${h.reason}`, h])).values()];
}

function linkItem(link: LinkFact, index: number, labels: VerifiedLabels | null, speakerBrand: string, checkedAt: string): CheckItem {
  const follow = followStep(link, checkedAt);
  const origin = checkAddressRules(link.origin, labels, speakerBrand, checkedAt);
  const dest = link.destination ? checkAddressRules(link.destination, labels, speakerBrand, checkedAt) : null;
  const hits: RuleHit[] = [follow.hit, ...origin.hits, ...(dest?.hits ?? [])].filter((h): h is RuleHit => h !== null);
  const steps: CheckStep[] = [follow.step, ...origin.steps];
  if (dest && link.destination) {
    steps.push(...dest.steps.map((s) => ({ ...s, label: `Đích ${link.destination?.host}: ${s.label}` })));
  }
  if (link.shownMismatch) {
    const source = machineSource("MoSafeMe: so chữ hiển thị với địa chỉ thật", checkedAt);
    hits.push({ code: "LK4", level: "caution", reason: link.shownMismatch, basis: "machine", source });
    steps.push(step("Chữ hiển thị và địa chỉ thật", link.shownMismatch, "machine", true, { source }));
  }
  const unique = dedupeHits(hits);
  // Câu mở đầu đã nói việc tìm đích, không lặp lại lý do LK3.
  const others = unique.filter((h) => h !== follow.hit);
  const summary =
    follow.hit && others.length === 0 ? `${follow.prefix}.` : summarize(follow.prefix, follow.hit ? others : unique);
  return {
    label: `Link ${index + 1}`,
    subject: link.raw,
    level: levelOf(unique),
    summary,
    hits: unique,
    steps,
  };
}

function linkGroup(facts: Facts, labels: VerifiedLabels | null, speakerBrand: string): CheckGroup | null {
  if (facts.links.length === 0) return null;
  const items = facts.links.map((l, i) => linkItem(l, i, labels, speakerBrand, facts.checkedAt));
  if (facts.disguisedLink) {
    const reason = "Địa chỉ được viết biến dạng (chèn dấu cách, [.], chữ \"chấm\"…) để né bộ lọc.";
    const source = machineSource("MoSafeMe: kiểm tra cách viết", facts.checkedAt);
    const hit: RuleHit = { code: "LK6", level: "caution", reason, basis: "machine", source };
    items.push({
      label: "Cách viết link",
      subject: "Toàn bài",
      level: "caution",
      summary: reason,
      hits: [hit],
      steps: [step("Cách viết", reason, "machine", true, { source })],
    });
  }
  return { branch: "link", title: "Link", items };
}

// ---------- Nhánh trang đang xem ----------

function pageGroup(facts: Facts, labels: VerifiedLabels | null, speakerBrand: string): CheckGroup | null {
  const page = facts.page;
  if (!page) return null;
  const checked = checkAddressRules(page, labels, speakerBrand, facts.checkedAt);
  const hits = dedupeHits(checked.hits).map((h) => ({ ...h, reason: `Trang bạn đang xem: ${h.reason}` }));
  return {
    branch: "page",
    title: "Trang đang xem",
    items: [
      {
        label: "Trang",
        subject: page.host,
        level: levelOf(hits),
        summary: summarize("", hits),
        hits,
        steps: [step("Cách kiểm", "Chỉ xét tên miền, không truy cập trang.", "machine", false), ...checked.steps],
      },
    ],
  };
}

// ---------- Nhánh email ----------

function emailItem(email: EmailFact, labels: VerifiedLabels | null, speaker: Speaker, checkedAt: string): CheckItem {
  const hits: RuleHit[] = [];
  const steps: CheckStep[] = [
    step(
      "Loại hộp thư",
      email.free ? `${email.domain} là hộp thư miễn phí, ai cũng tạo được.` : `Tên miền riêng ${email.domain}.`,
      "machine",
      false,
    ),
  ];
  if (email.google) {
    const g = googleStep({ url: `http://${email.domain}/`, host: email.domain, signals: [], google: email.google, newDomain: null });
    steps.push(g.step);
    if (g.hit) hits.push(g.hit);
  }
  const brand = labels?.speaker?.brand ?? "";
  if (!email.free) {
    const ai = aiDomainStep(email.domain, labels, brand, checkedAt, true);
    hits.push(...ai.hits);
    steps.push(...ai.steps);
  }
  if (labels) {
    const s = labels.speaker;
    const orgName = { ngan_hang: "ngân hàng", vi_dien_tu: "ví điện tử", co_quan_nha_nuoc: "cơ quan nhà nước" } as const;
    const kind = s && s.role === "to_chuc" && s.orgType in orgName ? orgName[s.orgType as keyof typeof orgName] : null;
    if (kind && email.free && s && !speaker.warning) {
      const reason = `Bài nhân danh ${kind} nhưng dùng hộp thư miễn phí ${email.domain}.`;
      hits.push({ code: "EM1", level: "caution", reason, basis: "ai", quote: s.quote });
      steps.push(step("Ai đang nói", reason, "ai", true, { quote: s.quote }));
    } else if (s) {
      steps.push(step("Ai đang nói", SPEAKER_TEXT[s.role], "ai", false, { quote: s.quote }));
    }
  } else {
    steps.push(step("Ai đang nói", NO_AI, "ai", false));
  }
  const unique = dedupeHits(hits);
  return { label: "Email", subject: email.address, level: levelOf(unique), summary: summarize("", unique), hits: unique, steps };
}

const SPEAKER_TEXT = {
  to_chuc: "Bài viết như thể tổ chức lên tiếng.",
  ca_nhan: "Một người nói về việc của mình.",
  ke_lai: "Người viết kể lại hoặc cảnh báo về tin khác.",
  khong_ro: "Chưa rõ ai đang nói.",
} as const;

// ---------- Nhánh số điện thoại ----------

const PHONE_KIND_TEXT = {
  mobile: "Số di động Việt Nam.",
  landline: "Số cố định Việt Nam.",
  hotline: "Số tổng đài 1800/1900.",
  foreign: "Số nước ngoài.",
  other: "Số không theo đầu số di động hay cố định hiện hành.",
} as const;

function phoneItem(phone: PhoneFact, labels: VerifiedLabels | null, speaker: Speaker, demo: boolean, checkedAt: string): CheckItem {
  const hits: RuleHit[] = [];
  const steps: CheckStep[] = [step("Loại số", PHONE_KIND_TEXT[phone.kind], "machine", false)];
  const demoNote = demo ? " (dữ liệu minh hoạ)" : "";
  if (phone.warned) {
    const reason = `Số ${phone.masked} có trong danh sách cảnh báo: ${phone.warned.reason}${demoNote}.`;
    const source = { ...phone.warned.source, checkedAt };
    // Bài cảnh báo nêu số của kẻ gian: vẫn cho biết số bị cảnh báo, nhưng không kết luận cả bài nguy hiểm.
    if (speaker.warning) {
      steps.push(step("Danh sách số bị cảnh báo", `${reason} Bài đang cảnh báo về số này nên không tính là dấu hiệu.`, "machine", false, { source }));
    } else {
      hits.push({ code: "N3", level: "danger", reason, basis: "machine", source });
      steps.push(step("Danh sách số bị cảnh báo", reason, "machine", true, { source }));
    }
  } else {
    steps.push(step("Danh sách số bị cảnh báo", `Không có trong danh sách${demoNote}.`, "machine", false));
  }

  if (!labels) {
    steps.push(step("Người gửi tự xưng", NO_AI, "ai", false));
  } else if (speaker.warning) {
    steps.push(step("Người gửi tự xưng", "Bài cảnh báo, kể lại hoặc hỏi han: bỏ qua luật DT1–DT3.", "ai", false));
  } else {
    const q = speaker.quote;
    const quote = q ? { quote: q } : {};
    // DT1, DT2 chỉ tính khi bài bảo người đọc liên hệ hay đòi điều gì; số của người chuyển tiền trong
    // thông báo biến động số dư không phải lời bảo liên hệ.
    const asks = [...labels.facts.keys()].some((c) => /^(TI|BM)/.test(c) || ["HD4", "HD5"].includes(c));
    if (speaker.trusted && phone.kind === "mobile" && asks) {
      const reason = "Người gửi tự xưng cơ quan, ngân hàng hoặc ví nhưng bảo liên hệ qua số di động.";
      hits.push({ code: "DT1", level: "caution", reason, basis: "ai", ...quote });
      steps.push(step("Người gửi tự xưng", reason, "ai", true, quote));
    } else if (speaker.trusted && phone.kind === "foreign" && asks) {
      const reason = "Người gửi tự xưng cơ quan trong nước nhưng dùng số nước ngoài.";
      hits.push({ code: "DT2", level: "caution", reason, basis: "ai", ...quote });
      steps.push(step("Người gửi tự xưng", reason, "ai", true, quote));
    } else {
      steps.push(step("Người gửi tự xưng", speaker.trusted ? "Tự xưng tổ chức, số không phải di động hay nước ngoài." : "Không tự xưng cơ quan, ngân hàng hay ví.", "ai", false, quote));
    }
    const prize = labels.facts.get("DU1");
    if (phone.digits.startsWith("1900") && prize && labels.facts.has("HD5")) {
      const reason = "Bảo gọi số 1900 (tính cước cao) để nhận quà, nhận tiền.";
      hits.push({ code: "DT3", level: "caution", reason, basis: "ai", quote: prize.quote });
      steps.push(step("Gọi để làm gì", reason, "ai", true, { quote: prize.quote }));
    }
  }
  const unique = dedupeHits(hits);
  return { label: "Số điện thoại", subject: phone.masked, level: levelOf(unique), summary: summarize("", unique), hits: unique, steps };
}

// ---------- Nhánh tài khoản ----------

function accountItem(
  account: AccountFact,
  facts: Facts,
  labels: VerifiedLabels | null,
  speaker: Speaker,
): CheckItem {
  const hits: RuleHit[] = [];
  const bank = account.bankBin ? (BANK_NAMES[account.bankBin] ?? account.bankBin) : null;
  const steps: CheckStep[] = [
    step("Ngân hàng", bank ? `${bank}${account.fromQr ? " (đọc từ mã QR)" : ""}.` : "Chưa rõ ngân hàng.", "machine", false),
  ];
  const w = account.warned;
  if (w) {
    const code = w.weight === "supporting" ? "TK1" : "N4";
    const extra = w.source ? { source: w.source } : {};
    if (speaker.warning) {
      steps.push(step("Danh sách tài khoản cảnh báo", `${w.reason} Bài đang cảnh báo về tài khoản này nên không tính là dấu hiệu.`, "machine", false, extra));
    } else {
      hits.push({ code, level: code === "N4" ? "danger" : "caution", reason: w.reason, basis: "machine", ...extra });
      steps.push(step("Danh sách tài khoản cảnh báo", w.reason, "machine", true, extra));
    }
  } else {
    steps.push(step("Danh sách tài khoản cảnh báo", "Không có trong danh sách (dữ liệu minh hoạ).", "machine", false));
  }

  if (account.fromQr) {
    const written = [...new Set(facts.textAccounts.map((a) => a.accountNumber))];
    if (written.length === 1 && written[0] !== account.accountNumber) {
      const reason = `Số tài khoản ghi trong tin khác số trong mã QR (${account.masked}).`;
      hits.push({ code: "TK3", level: "caution", reason, basis: "machine" });
      steps.push(step("So chữ với mã QR", reason, "machine", true));
    } else if (written.length === 1) {
      steps.push(step("So chữ với mã QR", "Số trong tin trùng số trong mã QR.", "machine", false));
    }
  }

  if (!labels) {
    steps.push(step("Ai đòi chuyển, ai nhận", NO_AI, "ai", false));
  } else if (speaker.warning) {
    steps.push(step("Ai đòi chuyển, ai nhận", "Bài cảnh báo, kể lại hoặc hỏi han: bỏ qua TK2, TK4.", "ai", false));
  } else {
    const r = labels.recipient;
    // TK2 chỉ tính khi bài đòi người đọc chuyển tiền (thông báo nhận tiền thì không).
    const wantsMoney = [...labels.facts.keys()].some((c) => c.startsWith("TI"));
    if (speaker.trusted && r?.kind === "ca_nhan" && wantsMoney) {
      const reason = "Người gửi tự xưng cơ quan, ngân hàng hoặc ví nhưng người nhận tiền là một cá nhân.";
      hits.push({ code: "TK2", level: "caution", reason, basis: "ai", quote: r.quote });
      steps.push(step("Người nhận tiền", reason, "ai", true, { quote: r.quote }));
    } else if (r) {
      steps.push(step("Người nhận tiền", r.kind === "ca_nhan" ? "Người nhận là một cá nhân." : "Người nhận là tổ chức.", "ai", false, { quote: r.quote }));
    }
    const safe = labels.facts.get("TI4");
    if (speaker.government && safe) {
      const reason = "Người tự xưng cơ quan nhà nước đòi chuyển tiền vào \"tài khoản an toàn\" hoặc \"tạm giữ\".";
      hits.push({ code: "TK4", level: "caution", reason, basis: "ai", quote: safe.quote });
      steps.push(step("Lý do chuyển tiền", reason, "ai", true, { quote: safe.quote }));
    }
  }
  const unique = dedupeHits(hits);
  return {
    label: account.fromQr ? "Tài khoản trong mã QR" : "Tài khoản",
    subject: `${account.masked}${bank ? ` · ${bank}` : ""}`,
    level: levelOf(unique),
    summary: summarize("", unique),
    hits: unique,
    steps,
  };
}

// ---------- Nhánh nội dung ----------

type NdRule = { code: string; reason: string; uses: readonly ContentFactCode[] };

/** Luật ND1–ND7, ND9–ND12; trả về các luật khớp kèm sự kiện làm căn cứ. */
function contentRules(f: VerifiedLabels["facts"], trusted: boolean): NdRule[] {
  const has = (...codes: ContentFactCode[]) => codes.filter((c) => f.has(c));
  const money = has("TI1", "TI2", "TI3", "TI4", "TI5", "TI6");
  const action = has("HD1", "HD2", "HD3", "HD4", "HD5");
  const threat = has("AL2", "AL3", "AL4", "AL6");
  const lure = has("DU1", "DU2", "DU3", "DU4", "DU5");
  const secret = has("AL5");
  const id = has("BM4");
  const selfClaim = has("NC1", "NC2");
  const out: NdRule[] = [];
  const add = (code: string, reason: string, uses: ContentFactCode[]) => out.push({ code, reason, uses });

  const secrets = has("BM1", "BM2", "BM3");
  if (secrets.length) add("ND1", "Đòi OTP, mật khẩu hoặc số thẻ.", secrets);
  const fee = has("TI2", "TI4");
  if (fee.length) add("ND2", "Đòi phí trước để nhận tiền, quà, khoản vay hoặc chuyển vào \"tài khoản tạm giữ\".", fee);
  if (f.has("HD1")) add("ND3", "Đòi cài ứng dụng ngoài kho ứng dụng.", ["HD1"]);
  else if (f.has("HD2") && trusted) add("ND3", "Đòi chia sẻ màn hình trong khi tự xưng cơ quan, ngân hàng.", ["HD2", "NC1"]);
  if (f.has("AL6")) add("ND4", "Doạ tung ảnh hoặc thông tin riêng.", ["AL6"]);
  if ((money.length || id.length) && (threat.length || secret.length || lure.length)) {
    add("ND5", "Đòi tiền hoặc giấy tờ, kèm doạ dẫm, bắt giữ bí mật hoặc dụ lợi.", [...money, ...id, ...threat, ...secret, ...lure]);
  }
  if ((money.length || id.length || action.length) && selfClaim.length && (threat.length || secret.length)) {
    add("ND6", "Tự xưng tổ chức hoặc người quen, đòi tiền hay hành động, kèm doạ dẫm hoặc bắt giữ bí mật.", [
      ...selfClaim,
      ...money,
      ...id,
      ...action,
      ...threat,
      ...secret,
    ]);
  }
  const promise = has("DU2", "DU3", "DU4", "DU5");
  const move = has("HD3", "HD4");
  if (promise.length && move.length) {
    add("ND7", "Mời việc nhẹ, lãi cao, vay dễ hoặc lấy lại tiền, kèm bấm link hay chuyển kênh.", [...promise, ...move]);
  }
  const transfer = has("TI1", "TI3");
  if (transfer.length && selfClaim.length && f.has("AL1")) {
    add("ND13", "Tự xưng tổ chức hoặc người quen, đòi chuyển tiền và giục gấp.", [...selfClaim, ...transfer, "AL1"]);
  }
  if (f.has("HD6")) {
    add("ND9", "Rủ mở hộ, cho thuê hay mua bán tài khoản ngân hàng, ví. Việc này bị pháp luật cấm, tài khoản thường bị dùng để nhận tiền lừa đảo.", ["HD6"]);
  }
  if (f.has("TI6")) add("ND10", "Đòi đặt cọc hay đóng phí để được nhận việc. Nơi tuyển dụng thật không thu tiền của người xin việc.", ["TI6"]);
  if (f.has("DU6")) add("ND11", "Mời chơi cờ bạc, cá cược hay game đổi thưởng ra tiền.", ["DU6"]);
  if (f.has("NC4") && f.has("HD4")) {
    add("ND12", "Tuyển việc online không rõ công ty hay địa chỉ, lại bảo nhắn qua ứng dụng khác. Kiểu tin này hay dẫn tới việc làm nhiệm vụ, đặt cọc.", ["NC4", "HD4"]);
  }
  return out;
}

const FACT_LABEL = (code: ContentFactCode) => code.slice(0, 2);
const FACT_GROUP: Record<string, string> = {
  BM: "Đòi bí mật",
  TI: "Đòi tiền",
  HD: "Đòi hành động",
  AL: "Áp lực",
  DU: "Dụ lợi",
  NC: "Ngữ cảnh",
};

function contentGroup(labels: VerifiedLabels | null, speaker: Speaker, droppedLabel: string): CheckGroup {
  if (!labels) {
    return {
      branch: "content",
      title: "Nội dung",
      items: [
        {
          label: "Lời lẽ trong tin",
          subject: "",
          level: "no_signal",
          summary: "Chưa phân tích được lời lẽ vì AI lỗi.",
          hits: [],
          steps: [step("AI đọc lời lẽ", NO_AI, "ai", false)],
        },
      ],
    };
  }
  const steps: CheckStep[] = [...labels.facts.values()].map((f) =>
    step(`${FACT_GROUP[FACT_LABEL(f.code)] ?? "Sự kiện"}`, `${capitalize(CONTENT_FACTS[f.code])}.`, "ai", !f.code.startsWith("NC"), { quote: f.quote }),
  );
  if (steps.length === 0) steps.push(step("AI đọc lời lẽ", "AI không thấy lời đòi hỏi, doạ dẫm hay dụ dỗ nào.", "ai", false));
  steps.push(step("Đối chiếu câu trích", droppedLabel, "machine", false));

  let hits: RuleHit[] = [];
  if (speaker.warning) {
    steps.push(step("Loại bài", "Bài cảnh báo, kể lại hoặc hỏi han: bỏ qua luật ND1–ND13.", "ai", false));
  } else {
    hits = contentRules(labels.facts, speaker.trusted).map((r) => {
      const quote = r.uses.map((c) => labels.facts.get(c)?.quote).find((q): q is string => !!q);
      return { code: r.code, level: "caution", reason: r.reason, basis: "ai", ...(quote ? { quote } : {}) };
    });
    const sc = labels.scenario;
    if (sc) {
      const src = sc.entry.sources[0];
      const source = src
        ? { name: `${src.publisher}: ${src.title}`, url: src.url, ...(src.publishedAt ? { checkedAt: src.publishedAt } : {}) }
        : undefined;
      // ND8: khớp kịch bản đã được cảnh báo (code đã kiểm câu trích và dấu hiệu chính của kịch bản)
      // và bài có đòi hỏi người đọc (tiền, bí mật, hành động) thì tự đủ để ra Đáng ngờ.
      const demands = [...labels.facts.keys()].some((c) => /^(TI|BM|HD)/.test(c));
      if (hits.length > 0 || demands) {
        hits.push({
          code: "ND8",
          level: "caution",
          reason: `Giống kịch bản đã được cảnh báo: ${sc.entry.title}.`,
          basis: "knowledge",
          quote: sc.quote,
          ...(source ? { source } : {}),
        });
      }
      steps.push(step("So kho kịch bản", `Giống kịch bản: ${sc.entry.title}.`, "knowledge", hits.length > 0, { quote: sc.quote, ...(source ? { source } : {}) }));
    } else {
      steps.push(step("So kho kịch bản", "Không khớp rõ kịch bản nào trong kho.", "knowledge", false));
    }
  }
  return {
    branch: "content",
    title: "Nội dung",
    items: [
      {
        label: "Lời lẽ trong tin",
        subject: "",
        level: levelOf(hits),
        summary: hits.length > 0 ? `${hits.length === 1 ? "1 dấu hiệu" : `${hits.length} dấu hiệu`}: ${hits[0]?.reason ?? ""}` : speaker.warning ? "Bài cảnh báo hoặc kể lại, không tính là dấu hiệu." : "Chưa thấy dấu hiệu.",
        hits,
        steps,
      },
    ],
  };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ---------- Gộp ----------

export type RulesOutcome = {
  level: RiskLevel;
  groups: CheckGroup[];
  hits: RuleHit[];
  /** AI lỗi và không luật nào khớp: không được hiện "chưa thấy dấu hiệu". */
  incomplete: boolean;
};

/** Áp toàn bộ luật. Mức chung = mức cao nhất của mọi luật khớp. */
export function applyRules(facts: Facts, labels: VerifiedLabels | null, demoPhones: boolean): RulesOutcome {
  const speaker = readSpeaker(labels, facts.redactedText);
  const speakerBrand = labels?.speaker?.brand ?? "";
  const droppedLabel =
    labels && labels.dropped > 0
      ? `Đã bỏ ${labels.dropped} nhận định của AI vì câu trích không có trong bài.`
      : "Mọi câu trích của AI đều khớp nguyên văn bài.";

  const groups: CheckGroup[] = [
    linkGroup(facts, labels, speakerBrand),
    pageGroup(facts, labels, speakerBrand),
    facts.emails.length > 0
      ? { branch: "email", title: "Email", items: facts.emails.map((e) => emailItem(e, labels, speaker, facts.checkedAt)) }
      : null,
    facts.phones.length > 0
      ? {
          branch: "phone",
          title: "Số điện thoại",
          items: facts.phones.map((p) => phoneItem(p, labels, speaker, demoPhones, facts.checkedAt)),
        }
      : null,
    facts.textAccounts.length > 0 || facts.qrAccount
      ? {
          branch: "account",
          title: "Tài khoản ngân hàng",
          items: [...facts.textAccounts, ...(facts.qrAccount ? [facts.qrAccount] : [])].map((a) =>
            accountItem(a, facts, labels, speaker),
          ),
        }
      : null,
    contentGroup(labels, speaker, droppedLabel),
  ].filter((g): g is CheckGroup => g !== null);

  const hits = groups.flatMap((g) => g.items.flatMap((i) => i.hits));
  const level = levelOf(hits);
  return { level, groups, hits, incomplete: labels === null && hits.length === 0 };
}

/** Đổi luật khớp thành bằng chứng dạng cũ (dùng cho khung chat và kết quả tạm). */
export function hitsToEvidence(hits: readonly RuleHit[]): Evidence[] {
  const seen = new Set<string>();
  const out: Evidence[] = [];
  for (const h of hits) {
    if (seen.has(h.reason)) continue;
    seen.add(h.reason);
    const level = h.basis === "machine" ? "verified" : h.basis;
    out.push({
      level,
      reason: h.reason,
      ...(h.quote ? { quote: h.quote } : {}),
      ...(h.source ? { source: h.source } : {}),
      ...(h.basis === "machine" ? { weight: h.level === "danger" ? "strong" : "supporting" } : {}),
    });
  }
  return out;
}
