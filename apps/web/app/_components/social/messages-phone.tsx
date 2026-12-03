"use client";

import { PHONE, THREADS, emailText, threadText, type PhoneItem, type Thread } from "@/lib/demo-content";
import { Avatar, CheckButton, FakeLink, Name } from "./parts";

/** Hộp tin nhắn: danh sách cuộc trò chuyện bên trái, nội dung bên phải. */
export function MessagesView({ threadId, onSelect }: { threadId: string; onSelect: (id: string) => void }) {
  const thread = THREADS.find((t) => t.id === threadId) ?? THREADS[0];
  if (!thread) return null;
  return (
    <section className="grid overflow-hidden rounded-xl bg-white shadow-sm md:grid-cols-[230px_1fr]">
      <ul className="flex gap-1 overflow-x-auto border-b border-slate-100 p-2 select-none md:flex-col md:overflow-visible md:border-r md:border-b-0" aria-label="Cuộc trò chuyện">
        {THREADS.map((t) => (
          <li key={t.id} className="shrink-0">
            <button
              type="button"
              onClick={() => onSelect(t.id)}
              aria-current={t.id === thread.id}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left ${t.id === thread.id ? "bg-indigo-50" : "hover:bg-slate-100"}`}
            >
              <Avatar person={t.contact} size="size-9" />
              <span className="hidden min-w-0 md:block">
                <span className="block truncate text-sm font-semibold">{t.contact.name}</span>
                <span className="block truncate text-xs text-slate-500">{t.preview}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <ThreadView thread={thread} />
    </section>
  );
}

function ThreadView({ thread }: { thread: Thread }) {
  return (
    <div id={thread.id} data-case={thread.id} className="flex min-h-[420px] scroll-mt-24 flex-col">
      <header className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
        <Avatar person={thread.contact} size="size-9" />
        <span className="min-w-0 flex-1">
          <Name person={thread.contact} className="block truncate text-sm" />
          <span className="block text-[11px] text-emerald-600 select-none">Đang hoạt động</span>
        </span>
        <CheckButton text={threadText(thread)} label="Kiểm tra cuộc trò chuyện" />
      </header>
      <ol data-sl-conversation className="flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-3">
        {thread.messages.map((m, i) => (
          <li key={i} data-sl-speaker={m.from} className={m.from === "me" ? "flex justify-end" : "flex justify-start"}>
            <div
              className={
                m.from === "me"
                  ? "max-w-[80%] rounded-2xl rounded-br-sm bg-indigo-600 px-3 py-1.5 text-white"
                  : "max-w-[80%] rounded-2xl rounded-bl-sm bg-slate-100 px-3 py-1.5"
              }
            >
              <p data-sl-message className="text-sm leading-snug">
                {m.text}
              </p>
              <p className={`mt-0.5 text-[10px] select-none ${m.from === "me" ? "text-right text-indigo-100" : "text-slate-400"}`}>{m.time}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="border-t border-slate-100 p-2 select-none" aria-hidden>
        <div className="rounded-full bg-slate-100 px-4 py-2 text-sm text-slate-400">Aa</div>
      </div>
    </div>
  );
}

const KIND_LABEL: Record<PhoneItem["kind"], string> = { sms: "Tin nhắn SMS", email: "Email", app: "Thông báo ứng dụng" };
const KIND_ICON: Record<PhoneItem["kind"], string> = { sms: "💬", email: "✉️", app: "🔔" };

/** Mô phỏng màn hình điện thoại: tin SMS, email, thông báo ứng dụng. */
export function PhoneView() {
  return (
    <section className="mx-auto w-full max-w-md overflow-hidden rounded-[2rem] border-8 border-slate-800 bg-slate-50 shadow-lg">
      <div className="flex justify-between bg-slate-800 px-5 pb-1 text-[11px] text-white select-none" aria-hidden>
        <span>09:41</span>
        <span>4G · 81%</span>
      </div>
      <p className="border-b border-slate-200 bg-white px-4 py-2 text-center text-xs text-slate-500 select-none">
        Điện thoại mô phỏng: SMS, email, thông báo. Bôi đen chữ hoặc bấm Kiểm tra.
      </p>
      <ul className="flex flex-col gap-2 p-3">
        {PHONE.map((p) => (
          <li key={p.id} id={p.id} data-case={p.id} className="scroll-mt-24 rounded-2xl bg-white p-3 shadow-sm transition-shadow">
            <div className="mb-1 flex items-center gap-2 text-xs text-slate-500 select-none">
              <span aria-hidden>{KIND_ICON[p.kind]}</span>
              <span>{KIND_LABEL[p.kind]}</span>
              <span className="ml-auto">{p.time}</span>
            </div>
            {p.kind === "email" ? (
              <>
                <p className="text-sm">
                  <span className="text-slate-500">Từ: </span>
                  <span className="font-semibold">{p.from}</span>
                </p>
                <p className="text-sm font-semibold">
                  <span className="font-normal text-slate-500">Tiêu đề: </span>
                  {p.subject}
                </p>
              </>
            ) : (
              <p className="text-sm font-semibold">{p.from}</p>
            )}
            <p className="mt-1 text-sm leading-snug break-words">
              {p.text}
              {p.link && (
                <>
                  {" "}
                  <FakeLink link={p.link} />
                </>
              )}
            </p>
            <div className="mt-2 flex justify-end">
              <CheckButton text={emailText(p)} links={p.link ? [p.link] : []} compact />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
