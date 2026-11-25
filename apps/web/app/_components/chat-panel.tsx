"use client";

import {
  CHAT_SUGGESTIONS,
  chatOpening,
  imageRoom,
  MAX_CHAT_QUESTIONS,
  MAX_QUESTION_LENGTH,
  mergeAttachmentText,
  type AnalysisResult,
  type ChatTurn,
  type RiskLevel,
} from "@scamlens/core";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { requestChat, type ChatCheck } from "@/lib/requests";
import {
  AttachmentPreview,
  readImageAttachment,
  useChatAttachment,
  type ImageAttachment,
} from "./chat-attachment";
import type { SelectionInfo } from "./overlay/selection";
import { EvidenceList } from "./result-panel";

const BANNER: Record<RiskLevel, { label: string; style: string }> = {
  danger: { label: "Nguy hiểm", style: "bg-red-600" },
  caution: { label: "Cần cảnh giác", style: "bg-amber-600" },
  no_signal: { label: "Chưa thấy dấu hiệu", style: "bg-slate-600" },
};

/** Câu hỏi mặc định khi người dùng chỉ gắn nội dung rồi bấm gửi. */
const ATTACHMENT_QUESTION = "Đoạn này có đáng ngờ không?";

const IMAGE_QUESTION = "Ảnh này có đáng ngờ không?";

const BOTH_QUESTION = "Đoạn và ảnh này có đáng ngờ không?";

/** Lượt hội thoại kèm những gì đã gắn (để hiển thị) và kết quả kiểm link. */
type Turn = ChatTurn & {
  check?: ChatCheck;
  selection?: { text: string; links: SelectionInfo["links"] };
  image?: ImageAttachment;
  /** Chữ đọc được từ ảnh; chưa có nghĩa là chưa đọc. */
  imageText?: string;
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
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const { pending, problem, attachImage, removeSelection, removeImage, clear } = useChatAttachment(!hidden);
  const attached = pending.selection !== null || pending.image !== null;
  const [reading, setReading] = useState(false);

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
    const updateLast = (changes: Partial<Turn>) => {
      current = current.map((t, i) => (i === current.length - 1 ? { ...t, ...changes } : t));
      setTurns(current);
    };
    let text = "";
    try {
      // Câu có ảnh: đọc chữ trước (chỉ một lần, thử lại không đọc lại nếu đã xong).
      const last = current.at(-1);
      if (last?.image && last.imageText === undefined) {
        setReading(true);
        const selected = last.selection?.text ?? null;
        const imageText = await readImageAttachment(last.image, imageRoom(selected));
        if (controller.signal.aborted) return;
        const text = mergeAttachmentText(selected, imageText);
        updateLast({ imageText, attachment: { text, links: last.selection?.links ?? [] } });
        setReading(false);
      }
      const request = { content, result, turns: current.map(toRequestTurn) };
      await requestChat(request, controller.signal, {
        onCheck: (check) => updateLast({ check, findings: check.findings }),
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
    setReading(false);
    setAnswer(null);
  };

  const ask = (question: string) => {
    const { selection, image } = pending;
    const fallback =
      selection && image ? BOTH_QUESTION : image ? IMAGE_QUESTION : selection ? ATTACHMENT_QUESTION : "";
    const text = question.trim() || fallback;
    if (!text || busy || left <= 0) return;
    const turn: Turn = { role: "user", content: text.slice(0, MAX_QUESTION_LENGTH) };
    if (selection) {
      turn.selection = { text: selection.text, links: selection.links };
      turn.attachment = { text: mergeAttachmentText(selection.text, null), links: selection.links };
    }
    // Có ảnh thì đoạn gắn được ghép lại sau khi đọc xong chữ trong ảnh.
    if (image) turn.image = image;
    setDraft("");
    clear();
    window.getSelection()?.removeAllRanges();
    // Câu hỏi trước bị lỗi thì thay bằng câu mới.
    const answered = turns.at(-1)?.role === "user" ? turns.slice(0, -1) : turns;
    void send([...answered, turn]);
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
        {busy && (
          <Bubble
            turn={{ role: "assistant", content: answer || (reading ? "Đang đọc chữ trong ảnh…" : "Đang trả lời…") }}
          />
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200" role="alert">
          {error}{" "}
          <button type="button" onClick={() => void send(turns)} className="font-semibold underline">
            Thử lại
          </button>
        </div>
      )}

      {asked === 0 && !attached && (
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

      {problem && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200" role="status">
          {problem}
        </p>
      )}

      <div ref={bottom} />
      <form
        onSubmit={onSubmit}
        onPaste={(e) => {
          const image = Array.from(e.clipboardData.files).find((f) => f.type.startsWith("image/"));
          if (!image || left <= 0) return;
          e.preventDefault();
          void attachImage(image);
        }}
        className="sticky -bottom-4 -mx-1 flex flex-col gap-1.5 bg-white px-1 pt-1 pb-2"
      >
        {left > 0 && (
          <AttachmentPreview pending={pending} onRemoveSelection={removeSelection} onRemoveImage={removeImage} />
        )}
        <div className="flex gap-2">
          <label
            title="Gắn ảnh từ máy"
            className="flex cursor-pointer items-center rounded-xl bg-slate-100 px-2.5 text-base focus-within:ring-2 focus-within:ring-indigo-200 hover:bg-slate-200"
          >
            <span aria-hidden>📎</span>
            <input
              type="file"
              accept="image/*"
              aria-label="Gắn ảnh"
              disabled={left <= 0}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void attachImage(file);
              }}
            />
          </label>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_QUESTION_LENGTH}
            disabled={left <= 0}
            aria-label="Câu hỏi của bạn"
            placeholder={
              left <= 0 ? "Đã hết lượt hỏi cho đoạn này" : attached ? "Hỏi về phần đã gắn…" : "Nhập câu hỏi…"
            }
            className="min-w-0 flex-1 rounded-xl bg-slate-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <button
            type="submit"
            disabled={busy || left <= 0 || (!draft.trim() && !attached)}
            className="rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            Gửi
          </button>
        </div>
        <p className="text-[11px] text-slate-500">
          Gắn thêm: bôi đen chữ, dán ảnh, bấm 📎 hoặc Alt + A. Còn {Math.max(0, left)} câu · Không lưu hội thoại · AI có thể sai.
          Đừng nhập mật khẩu hay mã OTP.
        </p>
      </form>
    </div>
  );
}

/** Bỏ phần chỉ dùng để hiển thị trước khi gửi lên máy chủ. */
function toRequestTurn({ role, content, attachment, findings }: Turn): ChatTurn {
  // Ảnh không gửi lên cùng hội thoại: AI trò chuyện chỉ nhận chữ đã đọc.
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

function Bubble({ turn }: { turn: Turn }) {
  const mine = turn.role === "user";
  return (
    <div className={mine ? "flex justify-end" : "flex justify-start"}>
      <div
        className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
          mine ? "rounded-br-sm bg-indigo-600 text-white" : "rounded-bl-sm bg-slate-100"
        }`}
      >
        {turn.image && (
          // eslint-disable-next-line @next/next/no-img-element -- ảnh tạm trong bộ nhớ
          <img src={turn.image.preview} alt="Ảnh đã gửi" className="mb-1 max-h-32 rounded-lg bg-white object-contain" />
        )}
        {turn.selection && (
          <p className="mb-1 line-clamp-4 border-l-2 border-indigo-200 pl-2 text-xs text-indigo-100 italic">
            “{turn.selection.text}”
          </p>
        )}
        {turn.imageText && (
          <details className="mb-1 text-xs text-indigo-100">
            <summary className="cursor-pointer">AI đọc được từ ảnh (có thể sai)</summary>
            <p className="mt-1 whitespace-pre-wrap">{turn.imageText}</p>
          </details>
        )}
        <p>{turn.content.trim()}</p>
      </div>
    </div>
  );
}
