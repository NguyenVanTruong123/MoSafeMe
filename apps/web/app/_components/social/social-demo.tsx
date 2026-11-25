"use client";

import { useRef, useState } from "react";
import { MAX_TEXT_LENGTH, MIN_TEXT_LENGTH } from "@/lib/api-contract";
import { CHAT, CONTACTS, ME, POSTS, type Person, type Post } from "@/lib/demo-content";
import { ShieldIcon } from "../overlay/floating-window";
import { useScamLens } from "../overlay/scamlens-overlay";
import { anchorFromElement } from "../overlay/selection";
import { ImageCheckBar, useImageCheck } from "./image-check";

/**
 * Trang mạng xã hội giả lập để thử ScamLens VN như khi dùng tiện ích trên trang thật.
 * Giờ, nút bấm, số lượt thích để `select-none` để không lẫn vào đoạn bôi đen.
 */
export function SocialDemo() {
  return (
    <div className="min-h-screen bg-[#eef0f3]">
      <TopBar />
      <DemoNotice />
      <div className="mx-auto grid max-w-[1400px] gap-6 px-3 py-4 sm:px-4 lg:grid-cols-[240px_minmax(0,620px)] lg:justify-center xl:grid-cols-[260px_minmax(0,620px)_260px] xl:justify-between">
        <LeftNav />
        <main className="flex min-w-0 flex-col gap-4">
          <Composer />
          <ChatDock />
          {POSTS.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </main>
        <RightRail />
      </div>
    </div>
  );
}

function Avatar({ person, size = "size-10" }: { person: Person; size?: string }) {
  return (
    <div
      aria-hidden
      className={`${size} ${person.color} flex shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white select-none`}
    >
      {person.name.charAt(0)}
    </div>
  );
}

function TopBar() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4 select-none">
      <div className="flex size-9 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white">k</div>
      <span className="hidden font-semibold text-slate-800 sm:block">Kết Nối</span>
      <div className="ml-2 hidden h-9 w-64 items-center rounded-full bg-slate-100 px-4 text-sm text-slate-400 md:flex">
        Tìm kiếm trên Kết Nối
      </div>
      <div className="ml-auto flex items-center gap-2">
        {["Trang chủ", "Tin nhắn", "Thông báo"].map((label) => (
          <span key={label} className="hidden rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 sm:block">
            {label}
          </span>
        ))}
        <Avatar person={ME} size="size-9" />
      </div>
    </header>
  );
}

function DemoNotice() {
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-[13px] text-amber-900">
      <ShieldIcon className="mr-1 inline size-4 align-[-3px]" />
      Đây là <b>mạng xã hội giả lập</b> để thử ScamLens VN. Bôi đen chữ bất kỳ trên trang, rồi bấm vào{" "}
      <span className="inline-block size-2.5 rounded-full bg-rose-500 align-middle ring-2 ring-white" /> chấm đỏ nhỏ ở cuối
      đoạn.
    </div>
  );
}

function LeftNav() {
  const items = ["Bạn bè", "Nhóm", "Đã lưu", "Kỷ niệm", "Chợ", "Video"];
  return (
    <nav className="hidden flex-col gap-1 select-none lg:flex" aria-label="Lối tắt">
      <div className="flex items-center gap-3 rounded-lg px-2 py-2">
        <Avatar person={ME} size="size-8" />
        <span className="text-sm font-medium">Bạn</span>
      </div>
      {items.map((item) => (
        <div key={item} className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm text-slate-700 hover:bg-slate-200/60">
          <span className="size-8 rounded-full bg-slate-200" aria-hidden />
          {item}
        </div>
      ))}
    </nav>
  );
}

function Composer() {
  const { analyze } = useScamLens();
  const [text, setText] = useState("");
  const buttonRef = useRef<HTMLButtonElement>(null);
  const imageCheck = useImageCheck();
  const trimmed = text.trim();
  const valid = trimmed.length >= MIN_TEXT_LENGTH && trimmed.length <= MAX_TEXT_LENGTH;

  return (
    <section className="rounded-xl bg-white p-3 shadow-sm">
      <div className="flex gap-3">
        <Avatar person={ME} />
        <label htmlFor="composer" className="sr-only">
          Dán tin nhắn đáng ngờ để kiểm tra
        </label>
        <textarea
          id="composer"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => {
            const image = Array.from(e.clipboardData.files).find((f) => f.type.startsWith("image/"));
            if (!image) return;
            e.preventDefault();
            imageCheck.check(image);
          }}
          maxLength={MAX_TEXT_LENGTH}
          rows={2}
          placeholder="Nhận được tin nhắn lạ? Dán vào đây để ScamLens VN kiểm tra…"
          className="min-h-10 flex-1 resize-y rounded-2xl bg-slate-100 px-4 py-2.5 text-[15px] outline-none placeholder:text-slate-500 focus:bg-slate-50 focus:ring-2 focus:ring-indigo-200"
        />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-slate-100 pt-2 select-none">
        <p className="text-xs text-slate-500">Không lưu nội dung tin nhắn.</p>
        <button
          ref={buttonRef}
          type="button"
          disabled={!valid}
          onClick={() => buttonRef.current && analyze(trimmed, anchorFromElement(buttonRef.current))}
          className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40"
        >
          <ShieldIcon className="size-4" />
          Kiểm tra
        </button>
      </div>
      <ImageCheckBar {...imageCheck} />
    </section>
  );
}

function formatCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1).replace(".", ",")}K` : String(n);
}

function PostCard({ post }: { post: Post }) {
  return (
    <article className="overflow-hidden rounded-xl bg-white shadow-sm">
      <header className="flex items-center gap-3 px-4 pt-3">
        <Avatar person={post.author} />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold">{post.author.name}</p>
          <p className="text-xs text-slate-500 select-none">
            {post.sponsored ? "Được tài trợ" : post.time} · 🌐
          </p>
        </div>
        <span className="ml-auto text-xl leading-none text-slate-400 select-none" aria-hidden>
          ···
        </span>
      </header>

      <p className="px-4 pt-2 pb-3 text-[15px] leading-relaxed whitespace-pre-line">
        {post.text}
        {post.link && (
          <>
            {" "}
            <a
              href={post.link.href}
              onClick={(e) => e.preventDefault()}
              draggable={false}
              rel="noopener noreferrer"
              className="text-indigo-600 underline"
            >
              {post.link.text}
            </a>
          </>
        )}
      </p>

      {post.image && (
        <div
          className={`flex aspect-[16/8] items-end bg-gradient-to-br ${post.image.tone} p-4 select-none`}
          role="img"
          aria-label={post.image.caption}
        >
          <span className="rounded-md bg-black/30 px-2 py-1 text-sm font-semibold text-white">{post.image.caption}</span>
        </div>
      )}

      <footer className="select-none">
        <div className="flex justify-between px-4 py-2 text-xs text-slate-500">
          <span>👍 {formatCount(post.reactions)}</span>
          <span>{formatCount(post.comments)} bình luận</span>
        </div>
        <div className="mx-4 grid grid-cols-3 border-t border-slate-100 py-1 text-sm font-medium text-slate-600">
          {["Thích", "Bình luận", "Chia sẻ"].map((a) => (
            <span key={a} className="rounded-md py-1.5 text-center hover:bg-slate-100">
              {a}
            </span>
          ))}
        </div>
      </footer>
    </article>
  );
}

function RightRail() {
  return (
    <aside className="hidden flex-col gap-2 select-none xl:flex">
      <p className="px-2 text-sm font-semibold text-slate-500">Người liên hệ</p>
      {CONTACTS.map((c) => (
        <div key={c.name} className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-200/60">
          <Avatar person={c} size="size-8" />
          {c.name}
        </div>
      ))}
    </aside>
  );
}

/** Khung chat nhỏ: góc dưới phải trên màn hình rộng, nằm trong bảng tin trên màn hình hẹp. */
function ChatDock() {
  const [open, setOpen] = useState(true);
  return (
    <section
      aria-label={`Trò chuyện với ${CHAT.contact.name}`}
      className="overflow-hidden rounded-xl bg-white shadow-sm xl:fixed xl:right-6 xl:bottom-0 xl:z-20 xl:w-80 xl:rounded-b-none xl:shadow-xl"
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 border-b border-slate-100 px-3 py-2 text-left select-none"
      >
        <Avatar person={CHAT.contact} size="size-8" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{CHAT.contact.name}</span>
          <span className="block text-[11px] text-emerald-600">Đang hoạt động</span>
        </span>
        <span className="text-slate-400" aria-hidden>
          {open ? "–" : "+"}
        </span>
      </button>

      {open && (
        <ol data-sl-conversation className="flex max-h-80 flex-col gap-1.5 overflow-y-auto bg-white px-3 py-3">
          {CHAT.messages.map((m) => (
            <li key={m.id} data-sl-speaker={m.from} className={m.from === "me" ? "flex justify-end" : "flex justify-start"}>
              <div
                className={
                  m.from === "me"
                    ? "max-w-[85%] rounded-2xl rounded-br-sm bg-indigo-600 px-3 py-1.5 text-white"
                    : "max-w-[85%] rounded-2xl rounded-bl-sm bg-slate-100 px-3 py-1.5"
                }
              >
                <p data-sl-message className="text-sm leading-snug">
                  {m.text}
                </p>
                <p
                  className={`mt-0.5 text-[10px] select-none ${m.from === "me" ? "text-right text-indigo-100" : "text-slate-400"}`}
                >
                  {m.time}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
