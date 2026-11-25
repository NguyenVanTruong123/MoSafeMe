"use client";

import {
  CHAT_SUGGESTIONS,
  chatOpening,
  MAX_CHAT_QUESTIONS,
  MAX_QUESTION_LENGTH,
  type AnalysisResult,
  type ChatTurn,
  type RiskLevel,
} from "@scamlens/core";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { requestChat } from "@/lib/requests";

const BANNER: Record<RiskLevel, { label: string; style: string }> = {
  danger: { label: "Nguy hiểm", style: "bg-red-600" },
  caution: { label: "Cần cảnh giác", style: "bg-amber-600" },
  no_signal: { label: "Chưa thấy dấu hiệu", style: "bg-slate-600" },
};

type Props = {
  content: string;
  result: AnalysisResult;
  /** Ẩn khi đang xem lại kết quả; hội thoại vẫn được giữ. */
  hidden: boolean;
  onBack: () => void;
};

/** Hỏi đáp tiếp về đoạn vừa kiểm tra. Hội thoại chỉ nằm trong cửa sổ này. */
export function ChatPanel({ content, result, hidden, onBack }: Props) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (!hidden && (turns.length > 0 || answer !== null)) bottom.current?.scrollIntoView({ block: "nearest" });
  }, [turns, answer, error, hidden]);

  const busy = answer !== null;
  const asked = turns.filter((t) => t.role === "user").length;
  const left = MAX_CHAT_QUESTIONS - asked;
  const banner = BANNER[result.level];

  /** Gửi hội thoại kết thúc bằng câu hỏi và nhận câu trả lời hiện dần. */
  const send = async (next: ChatTurn[]) => {
    setTurns(next);
    setAnswer("");
    setError(null);
    const controller = new AbortController();
    abort.current = controller;
    let text = "";
    try {
      await requestChat({ content, result, turns: next }, controller.signal, (delta) => {
        text += delta;
        setAnswer(text);
      });
      setTurns([...next, { role: "assistant", content: text.trim().slice(0, 3000) || "…" }]);
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    }
    setAnswer(null);
  };

  const ask = (question: string) => {
    const text = question.trim();
    if (!text || busy || left <= 0) return;
    setDraft("");
    // Câu hỏi trước bị lỗi thì thay bằng câu mới.
    const answered = turns.at(-1)?.role === "user" ? turns.slice(0, -1) : turns;
    void send([...answered, { role: "user", content: text.slice(0, MAX_QUESTION_LENGTH) }]);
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
        <Bubble role="assistant" text={chatOpening(result.level)} />
        {turns.map((t, i) => (
          <Bubble key={i} role={t.role} text={t.content} />
        ))}
        {busy && <Bubble role="assistant" text={answer || "Đang trả lời…"} />}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200" role="alert">
          {error}{" "}
          <button type="button" onClick={() => void send(turns)} className="font-semibold underline">
            Thử lại
          </button>
        </div>
      )}

      {asked === 0 && (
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
      <form onSubmit={onSubmit} className="sticky -bottom-4 -mx-1 flex flex-col gap-1 bg-white px-1 pt-1 pb-2">
        <div className="flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_QUESTION_LENGTH}
            disabled={left <= 0}
            aria-label="Câu hỏi của bạn"
            placeholder={left > 0 ? "Nhập câu hỏi…" : "Đã hết lượt hỏi cho đoạn này"}
            className="min-w-0 flex-1 rounded-xl bg-slate-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <button
            type="submit"
            disabled={busy || left <= 0 || !draft.trim()}
            className="rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            Gửi
          </button>
        </div>
        <p className="text-[11px] text-slate-500">
          Còn {Math.max(0, left)} câu · Không lưu hội thoại · AI có thể sai. Đừng nhập mật khẩu hay mã OTP.
        </p>
      </form>
    </div>
  );
}

function Bubble({ role, text }: { role: ChatTurn["role"]; text: string }) {
  const mine = role === "user";
  return (
    <div className={mine ? "flex justify-end" : "flex justify-start"}>
      <p
        className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
          mine ? "rounded-br-sm bg-indigo-600 text-white" : "rounded-bl-sm bg-slate-100"
        }`}
      >
        {text.trim()}
      </p>
    </div>
  );
}
