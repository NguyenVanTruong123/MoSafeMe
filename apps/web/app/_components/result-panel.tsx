import { GOOGLE_ADVISORY_NAME, type CheckGroup, type CheckItem, type Evidence } from "@scamlens/core";
import { useState } from "react";
import type { AnalyzeResponse } from "@/lib/api-contract";
import { CheckRow, type ActiveRow } from "./check-row";
import { EVIDENCE_STYLE, formatCheckedAt, RISK_STYLE } from "./result-styles";

type Props = {
  analyzedText: string;
  response: AnalyzeResponse;
  skippedLinks: number;
  onChat: () => void;
};

type Row = { key: string; group: CheckGroup; item: CheckItem };

function splitRows(groups: readonly CheckGroup[]) {
  const flagged: { group: CheckGroup; rows: Row[] }[] = [];
  const clean: Row[] = [];
  for (const group of groups) {
    const rows = group.items.map((item, index): Row => ({ key: `${group.branch}-${index}`, group, item }));
    const bad = rows.filter((r) => r.item.level !== "no_signal");
    if (bad.length > 0) flagged.push({ group, rows: bad });
    clean.push(...rows.filter((r) => r.item.level === "no_signal"));
  }
  return { flagged, clean };
}

function usesGoogleAdvisory(groups: readonly CheckGroup[]): boolean {
  return groups.some((g) => g.items.some((i) => i.hits.some((h) => h.source?.name === GOOGLE_ADVISORY_NAME)));
}

export function ResultPanel({ analyzedText, response, skippedLinks, onChat }: Props) {
  const { result, checks, aiModel } = response;
  const risk = RISK_STYLE[result.level];
  const { flagged, clean } = splitRows(checks);
  const [active, setActive] = useState<ActiveRow | null>(null);
  const rowProps = (row: Row) => ({
    rowKey: row.key,
    item: row.item,
    active,
    setActive,
  });

  return (
    <div className="flex flex-col gap-4" data-check-panel="">
      <section className={`flex flex-col gap-2 rounded-xl p-3 ring-1 ${risk.box}`}>
        <div>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${risk.badge}`}>{risk.label}</span>
        </div>
        {result.scamType && <p className="text-sm font-semibold">{result.scamType}</p>}
        <p className="text-[15px] leading-relaxed">{result.summary}</p>
      </section>

      {aiModel === null && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200" role="status">
          AI đang không phản hồi nên phần lời lẽ <b>chưa được phân tích</b>. Kết quả dưới đây chỉ dựa trên các kiểm tra
          do máy tự đo, có thể còn dấu hiệu khác.
        </p>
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

      {flagged.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">Bằng chứng</h3>
          <p className="text-xs text-slate-500">Di chuột hoặc bấm vào từng dòng để xem các bước đã xác minh.</p>
          {flagged.map(({ group, rows }) => (
            <div key={group.branch} className="rounded-xl border border-slate-200 p-2">
              <p className="px-1 pb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">{group.title}</p>
              <ul className="flex flex-col gap-1">
                {rows.map((row) => (
                  <CheckRow key={row.key} {...rowProps(row)} />
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {usesGoogleAdvisory(checks) && (
        <p className="text-xs leading-relaxed text-slate-500">
          Google cố gắng cung cấp thông tin chính xác và mới nhất về trang không an toàn, nhưng không bảo đảm đầy đủ
          và không có sai sót: có thể có trang rủi ro chưa được nhận diện, hoặc trang bị nhận diện nhầm.
        </p>
      )}
      {aiModel !== null && <p className="text-xs text-slate-500">Một số nhận định do AI đưa ra. AI có thể nhận định sai.</p>}

      {clean.length > 0 && (
        <details className="group/clean text-sm">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700 select-none">
            Đã kiểm tra, chưa thấy dấu hiệu ({clean.length})
          </summary>
          <ul className="mt-2 flex flex-col gap-1">
            {clean.map((row) => (
              <CheckRow key={row.key} {...rowProps(row)} groupTitle={row.group.title} />
            ))}
          </ul>
        </details>
      )}

      <details className="text-sm">
        <summary className="cursor-pointer text-sm font-semibold text-slate-700 select-none">
          Chúng tôi đã kiểm tra thế nào
        </summary>
        <HowWeChecked response={response} skippedLinks={skippedLinks} analyzedText={analyzedText} />
      </details>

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

      <button
        type="button"
        onClick={onChat}
        className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
      >
        Trao đổi thêm với AI
      </button>
      <p className="-mt-2 text-center text-xs text-slate-500">Còn {response.remainingUses} lượt kiểm tra trong phiên này.</p>
    </div>
  );
}

function HowWeChecked({
  response,
  skippedLinks,
  analyzedText,
}: {
  response: AnalyzeResponse;
  skippedLinks: number;
  analyzedText: string;
}) {
  const { checkedLinks, visitedLinks, safeBrowsing, aiModel, redactedCount, droppedLabels } = response;
  return (
    <div className="mt-2 flex flex-col gap-1 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200">
      {skippedLinks > 0 && (
        <p>
          Đã bỏ qua {skippedLinks} link nội bộ của trang này (tên người, giờ đăng…), không gửi đi. Công cụ không xác minh
          được trang hay tài khoản trên đó là thật hay giả.
        </p>
      )}
      {checkedLinks > 0 && <p>Đã kiểm tra {checkedLinks} đường link trong đoạn này.</p>}
      {visitedLinks > 0 && (
        <p>
          Máy chủ đã truy cập {visitedLinks} link để tìm đích thật (thiết bị của bạn không mở link). Chủ link có thể biết
          link vừa được truy cập.
        </p>
      )}
      {safeBrowsing === "checked" && <p>Đã tra cứu các địa chỉ với Google Safe Browsing.</p>}
      {(safeBrowsing === "unavailable" || safeBrowsing === "not_configured") && <p>Chưa tra cứu được với Google Safe Browsing.</p>}
      <p>Danh sách số điện thoại và tài khoản bị cảnh báo hiện là dữ liệu minh hoạ.</p>
      {aiModel !== null ? (
        <p>AI ({aiModel}) chỉ điền nhãn và câu trích; mức cảnh báo do luật của hệ thống quyết định.</p>
      ) : (
        <p>AI không phản hồi nên các luật cần AI đã được bỏ qua.</p>
      )}
      {droppedLabels > 0 && <p>Đã bỏ {droppedLabels} nhận định của AI vì câu trích không có trong bài.</p>}
      {redactedCount > 0 && <p>Đã che {redactedCount} thông tin nhạy cảm (số thẻ, OTP, số điện thoại…) trước khi gửi cho AI.</p>}
      <p className="mt-1 font-semibold text-slate-700">Đoạn đã kiểm tra</p>
      <p className="rounded-md bg-white p-2 whitespace-pre-wrap text-slate-700 ring-1 ring-slate-200">{analyzedText}</p>
    </div>
  );
}

/** Danh sách bằng chứng dạng gọn: dùng cho kết quả tạm khi đang chờ và trong khung chat. */
export function EvidenceList({ evidence }: { evidence: Evidence[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {evidence.map((e, i) => (
        <EvidenceItem key={i} evidence={e} />
      ))}
    </ul>
  );
}

function EvidenceItem({ evidence }: { evidence: Evidence }) {
  const style = EVIDENCE_STYLE[evidence.level];
  return (
    <li className="rounded-xl border border-slate-200 p-3">
      <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${style.chip}`}>
        {style.label}
      </span>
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
          {evidence.source.checkedAt && ` · ${formatCheckedAt(evidence.source.checkedAt)}`}
        </p>
      )}
    </li>
  );
}
