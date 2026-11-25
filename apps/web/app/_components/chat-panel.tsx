"use client";

import {
  CHAT_SUGGESTIONS,
  chatOpening,
  MAX_ATTACHMENT_LENGTH,
  MAX_CHAT_QUESTIONS,
  MAX_QUESTION_LENGTH,
  type AnalysisResult,
  type ChatAttachment,
  type ChatTurn,
  type RiskLevel,
} from "@scamlens/core";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { requestChat, type ChatCheck } from "@/lib/requests";
import { usePageAttachment } from "./overlay/chat-presence";
import { EvidenceList } from "./result-panel";

const BANNER: Record<RiskLevel, { label: string; style: string }> = {
  danger: { label: "Nguy hiểm", style: "bg-red-600" },
  caution: { label: "Cần cảnh giác", style: "bg-amber-600" },
  no_signal: { label: "Chưa thấy dấu hiệu", style: "bg-slate-600" },
};

/** Câu hỏi mặc định khi người dùng chỉ gắn đoạn rồi bấm gửi. */
const ATTACHMENT_QUESTION = "Đoạn này có đáng ngờ không?";

/** Lượt hội thoại kèm kết quả kiểm link để hiển thị. */
type Turn = ChatTurn & { check?: ChatCheck };

type Props = {
  content: string;
  result: AnalysisResult;
  /** Ẩn khi đang xem lại kết quả; hội thoại vẫn được giữ. */
  hidden: boolean;
  onBack: () => void;
};

/** Hỏi đáp tiếp về đoạn vừa kiểm tra. Hội thoại chỉ nằm trong cửa sổ này. */
export function ChatPanel({ content, result, hidden, onBack }: Props) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const { attachment, clearAttachment } = usePageAttachment(!hidden);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (!hidden && (turns.length > 0 || answer !== null)) bottom.current?.scrollIntoView({ block: "nearest" });
  }, [turns, answer, error, hidden]);

  const busy = answer !== null;
  const asked = turns.filter((t) => t.role === "user").length;
  const left = MAX_CHAT_QUESTIONS - asked;
  const banner = BANNER[result.level];

  /** Gửi hội thoại kết thúc bằng câu hỏi, nhận kết quả kiểm link rồi câu trả lời hiện dần. */
  const send = async (next: Turn[]) => {
    setTurns(next);
    setAnswer("");
    setError(null);
    const controller = new AbortController();
    abort.current = controller;
    let current = next;
    let text = "";
    try {
      const request = { content, result, turns: next.map(toRequestTurn) };
      await requestChat(request, controller.signal, {
        onCheck: (check) => {
          current = next.map((t, i) => (i === next.length - 1 ? { ...t, check, findings: check.findings } : t));
          setTurns(current);
        },
        onDelta: (delta) => {
          text += delta;
          setAnswer(text);
        },
      });
      setTurns([...current, { role: "assistant", content: text.trim().slice(0, 3000) || "…" }]);
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    }
    setAnswer(null);
  };

  const ask = (question: string) => {
    const attached: ChatAttachment | undefined = attachment
      ? { text: attachment.text.slice(0, MAX_ATTACHMENT_LENGTH), links: attachment.links }
      : undefined;
    const text = question.trim() || (attached ? ATTACHMENT_QUESTION : "");
    if (!text || busy || left <= 0) return;
    setDraft("");
    clearAttachment();
    window.getSelection()?.removeAllRanges();
    // Câu hỏi trước bị lỗi thì thay bằng câu mới.
    const answered = turns.at(-1)?.role === "user" ? turns.slice(0, -1) : turns;
    const turn: Turn = { role: "user", content: text.slice(0, MAX_QUESTION_LENGTH) };
    void send([...answered, attached ? { ...turn, attachment: attached } : turn]);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(draft);
  };

  return (
    <div className={hidden ? "hidden" : "flex flex-col gap-3"}>
      <button type="button" onClick={onBack} className="self-start text-sm text-indigo-600 underline">
        ‹ Xem lại kết quả
      </button>
      <p className={`rounded-lg px-3 py-2 text-sm font-semibold text-white ${banner.style}`}>
        {banner.label}
        {result.scamType && <span className="font-normal"> · {result.scamType}</span>}
      </p>

      <div className="flex flex-col gap-2" aria-live="polite">
        <Bubble turn={{ role: "assistant", content: chatOpening(result.level) }} />
        {turns.map((t, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Bubble turn={t} />
            {t.check && <CheckSummary check={t.check} />}
          </div>
        ))}
        {busy && <Bubble turn={{ role: "assistant", content: answer || "Đang trả lời…" }} />}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200" role="alert">
          {error}{" "}
          <button type="button" onClick={() => void send(turns)} className="font-semibold underline">
            Thử lại
          </button>
        </div>
      )}

      {asked === 0 && !attachment && (
        <div className="flex flex-wrap gap-2">
          {CHAT_SUGGESTIONS[result.level].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => ask(s)}
              className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div ref={bottom} />
      <form onSubmit={onSubmit} className="sticky -bottom-4 -mx-1 flex flex-col gap-1.5 bg-white px-1 pt-1 pb-2">
        {attachment && left > 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-indigo-800">Đoạn đã chọn (chưa gửi)</p>
              <p className="line-clamp-2 text-xs text-slate-700 italic">“{attachment.text}”</p>
            </div>
            <button type="button" onClick={clearAttachment} aria-label="Bỏ đoạn đã chọn" className="text-slate-500">
              ✕
            </button>
          </div>
        )}
        <div className="flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_QUESTION_LENGTH}
            disabled={left <= 0}
            aria-label="Câu hỏi của bạn"
            placeholder={
              left <= 0 ? "Đã hết lượt hỏi cho đoạn này" : attachment ? "Hỏi về đoạn đã chọn…" : "Nhập câu hỏi…"
            }
            className="min-w-0 flex-1 rounded-xl bg-slate-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <button
            type="submit"
            disabled={busy || left <= 0 || (!draft.trim() && !attachment)}
            className="rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            Gửi
          </button>
        </div>
        <p className="text-[11px] text-slate-500">
          Bôi đen chữ trên trang để gắn vào câu hỏi. Còn {Math.max(0, left)} câu · Không lưu hội thoại · AI có thể sai.
          Đừng nhập mật khẩu hay mã OTP.
        </p>
      </form>
    </div>
  );
}

/** Bỏ phần chỉ dùng để hiển thị trước khi gửi lên máy chủ. */
function toRequestTurn({ role, content, attachment, findings }: Turn): ChatTurn {
  return { role, content, ...(attachment ? { attachment } : {}), ...(findings ? { findings } : {}) };
}

function CheckSummary({ check }: { check: ChatCheck }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
      <p className="px-1 text-xs font-semibold text-slate-600">Kết quả kiểm tra link</p>
      {check.evidence.length > 0 ? (
        <EvidenceList evidence={check.evidence} />
      ) : (
        <p className="px-1 text-xs text-slate-600">
          Đã kiểm tra {check.checkedLinks} đường link: chưa thấy dấu hiệu. Điều đó không bảo đảm là an toàn.
        </p>
      )}
    </div>
  );
}

function Bubble({ turn }: { turn: ChatTurn }) {
  const mine = turn.role === "user";
  return (
    <div className={mine ? "flex justify-end" : "flex justify-start"}>
      <div
        className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
          mine ? "rounded-br-sm bg-indigo-600 text-white" : "rounded-bl-sm bg-slate-100"
        }`}
      >
        {turn.attachment && (
          <p className="mb-1 line-clamp-4 border-l-2 border-indigo-200 pl-2 text-xs text-indigo-100 italic">
            “{turn.attachment.text}”
          </p>
        )}
        <p>{turn.content.trim()}</p>
      </div>
    </div>
  );
}
