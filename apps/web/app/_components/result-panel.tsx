import { GOOGLE_ADVISORY_NAME, type Evidence, type EvidenceLevel, type RiskLevel } from "@scamlens/core";
import type { AnalyzeResponse } from "@/lib/api-contract";

const RISK_STYLE: Record<RiskLevel, { label: string; badge: string; bar: string }> = {
  danger: { label: "Nguy hiểm", badge: "bg-red-600 text-white", bar: "bg-red-600" },
  caution: { label: "Cần cảnh giác", badge: "bg-amber-500 text-white", bar: "bg-amber-500" },
  // Cố ý không dùng màu xanh lá: "chưa thấy dấu hiệu" không có nghĩa là an toàn.
  no_signal: { label: "Chưa thấy dấu hiệu", badge: "bg-slate-600 text-white", bar: "bg-slate-400" },
};

const EVIDENCE_STYLE: Record<EvidenceLevel, { label: string; chip: string }> = {
  verified: { label: "Đã kiểm chứng", chip: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  knowledge: { label: "Theo cảnh báo đã công bố", chip: "bg-blue-50 text-blue-800 ring-blue-200" },
  ai: { label: "AI nhận định", chip: "bg-slate-100 text-slate-700 ring-slate-200" },
};

type Props = {
  analyzedText: string;
  response: AnalyzeResponse;
};

export function ResultPanel({ analyzedText, response }: Props) {
  const { result, downgraded, raisedBySystem, droppedEvidence, redactedCount, checkedLinks } = response;
  const { aiModel, safeBrowsing } = response;
  const hasGoogleEvidence = result.evidence.some((e) => e.source?.name === GOOGLE_ADVISORY_NAME);
  const risk = RISK_STYLE[result.level];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${risk.badge}`}>{risk.label}</span>
      </div>

      <div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden>
          <div className={`h-full ${risk.bar}`} style={{ width: `${result.score}%` }} />
        </div>
        <p className="mt-1 text-xs text-slate-500">Mức nghi ngờ {result.score}/100</p>
      </div>

      {result.scamType && <p className="text-sm font-semibold">{result.scamType}</p>}
      <p className="text-[15px] leading-relaxed">{result.summary}</p>

      {aiModel === null && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200" role="status">
          AI đang không phản hồi nên phần lời lẽ <b>chưa được phân tích</b>. Kết quả dưới đây chỉ dựa trên đường link.
        </p>
      )}

      <div className="flex flex-col gap-1 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200">
          {checkedLinks > 0 && <p>Đã kiểm tra {checkedLinks} đường link trong đoạn này.</p>}
          {response.visitedLinks > 0 && (
            <p>
              Máy chủ đã truy cập {response.visitedLinks} link để tìm đích thật (thiết bị của bạn không mở link). Chủ
              link có thể biết link vừa được truy cập.
            </p>
          )}
          {safeBrowsing === "checked" && <p>Đã tra cứu các link với Google Safe Browsing.</p>}
          {(safeBrowsing === "unavailable" || safeBrowsing === "not_configured") && checkedLinks > 0 && (
            <p>Chưa tra cứu được với Google Safe Browsing.</p>
          )}
          {aiModel !== null && <p>Lời lẽ được phân tích bởi AI ({aiModel}). AI có thể nhận định sai.</p>}
          {redactedCount > 0 && (
            <p>Đã che {redactedCount} thông tin nhạy cảm (số thẻ, OTP, số điện thoại…) trước khi gửi cho AI.</p>
          )}
          {raisedBySystem && <p>Kiểm tra link phát hiện dấu hiệu rõ ràng nên hệ thống nâng mức cảnh báo.</p>}
          {downgraded && <p>AI đề xuất mức cao hơn, nhưng chưa có bằng chứng kiểm chứng nên hệ thống hạ mức.</p>}
          {droppedEvidence > 0 && (
            <p>
              Đã loại {droppedEvidence} nhận định của AI vì trích dẫn không có trong đoạn tin nhắn.
            </p>
          )}
        </div>

      {result.evidence.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold">Bằng chứng</h3>
          <EvidenceList evidence={result.evidence} />
        </section>
      )}

      {hasGoogleEvidence && (
        <p className="text-xs leading-relaxed text-slate-500">
          Google cố gắng cung cấp thông tin chính xác và mới nhất về trang không an toàn, nhưng không bảo đảm đầy đủ
          và không có sai sót: có thể có trang rủi ro chưa được nhận diện, hoặc trang bị nhận diện nhầm.
        </p>
      )}

      {result.clarifyingQuestions.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold">Câu nên hỏi lại người gửi</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {result.clarifyingQuestions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </section>
      )}

      {result.actions.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold">Nên làm</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {result.actions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </section>
      )}

      <details className="text-xs text-slate-500">
        <summary className="cursor-pointer select-none">Đoạn đã kiểm tra</summary>
        <p className="mt-2 rounded-lg bg-slate-50 p-3 whitespace-pre-wrap text-slate-700">{analyzedText}</p>
      </details>

      <p className="text-xs text-slate-500">Còn {response.remainingUses} lượt kiểm tra trong phiên này.</p>

      <button
        type="button"
        disabled
        className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
        title="Sắp có"
      >
        Trao đổi thêm với AI (sắp có)
      </button>
    </div>
  );
}

/** Ngày đăng nguồn dạng "2025-08-01" thành "đăng ngày 01/08/2025". */
function formatPublishedAt(date: string): string {
  return `đăng ngày ${date.split("-").reverse().join("/")}`;
}

export function EvidenceList({ evidence }: { evidence: Evidence[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {evidence.map((e, i) => (
        <EvidenceItem key={i} evidence={e} />
      ))}
    </ul>
  );
}

/** Hiển thị thời điểm kiểm tra theo giờ Việt Nam; chuỗi không phải ngày giờ thì giữ nguyên. */
function formatCheckedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `kiểm tra lúc ${d.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" })}`;
}

function EvidenceItem({ evidence }: { evidence: Evidence }) {
  const style = EVIDENCE_STYLE[evidence.level];
  return (
    <li className="rounded-xl border border-slate-200 p-3">
      <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${style.chip}`}>
        {style.label}
      </span>
      {evidence.weight === "supporting" && (
        <span className="ml-1.5 inline-block rounded-md bg-slate-50 px-2 py-0.5 text-[11px] text-slate-500 ring-1 ring-slate-200">
          Tín hiệu phụ
        </span>
      )}
      <p className="mt-2 text-sm">{evidence.reason}</p>
      {evidence.quote && (
        <blockquote className="mt-2 border-l-2 border-red-300 pl-3 text-sm text-slate-600 italic">
          “{evidence.quote}”
        </blockquote>
      )}
      {evidence.source && (
        <p className="mt-2 text-xs text-slate-500">
          Nguồn:{" "}
          {evidence.source.url ? (
            <a href={evidence.source.url} target="_blank" rel="noopener noreferrer" className="underline">
              {evidence.source.name}
            </a>
          ) : (
            evidence.source.name
          )}
          {evidence.source.checkedAt &&
            ` · ${(evidence.level === "knowledge" ? formatPublishedAt : formatCheckedAt)(evidence.source.checkedAt)}`}
        </p>
      )}
    </li>
  );
}
