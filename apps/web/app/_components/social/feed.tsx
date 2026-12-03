"use client";

import { useRef, useState } from "react";
import { MAX_TEXT_LENGTH, MIN_TEXT_LENGTH } from "@/lib/api-contract";
import { FEED, GROUPS, ME, postText, type Comment, type Post } from "@/lib/demo-content";
import { ShieldIcon } from "../overlay/shield-logo";
import { useScamLens } from "../overlay/scamlens-overlay";
import { anchorFromElement } from "../overlay/selection";
import { ImageCheckBar, useImageCheck } from "./image-check";
import { Avatar, Card, CheckButton, FakeLink, formatCount, Name } from "./parts";

/** Ô dán tin nhắn hoặc ảnh để kiểm tra, ở đầu bảng tin. */
export function Composer() {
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
          placeholder="Nhận được tin nhắn lạ? Dán vào đây để MoSafeMe kiểm tra…"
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

function PostImage({ image }: { image: NonNullable<Post["image"]> }) {
  if ("src" in image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image.src} alt={image.alt} className="w-full bg-slate-50 object-contain select-none" />;
  }
  return (
    <div className={`flex aspect-[16/8] items-end bg-gradient-to-br ${image.tone} p-4 select-none`} role="img" aria-label={image.caption}>
      <span className="rounded-md bg-black/30 px-2 py-1 text-sm font-semibold text-white">{image.caption}</span>
    </div>
  );
}

function CommentRow({ c }: { c: Comment }) {
  return (
    <li id={c.id} data-case={c.id} className="flex scroll-mt-24 gap-2 rounded-lg transition-shadow">
      <Avatar person={c.author} size="size-8" />
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl bg-slate-100 px-3 py-2">
          <Name person={c.author} className="text-[13px]" />
          <p className="text-sm leading-snug">{c.text}</p>
        </div>
        <div className="mt-1 flex items-center gap-3 px-3 text-[11px] text-slate-500 select-none">
          <span>{c.time}</span>
          <span className="font-semibold">Thích</span>
          <span className="font-semibold">Phản hồi</span>
          <span className="ml-auto">
            <CheckButton text={c.text} compact />
          </span>
        </div>
      </div>
    </li>
  );
}

export function PostCard({ post }: { post: Post }) {
  const [showComments, setShowComments] = useState(post.comments.length > 0);
  return (
    <Card id={post.id} className="overflow-hidden">
      <header className="flex items-start gap-3 px-4 pt-3">
        <Avatar person={post.author} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px]">
            {post.group ? (
              <>
                <span className="font-semibold">{post.group}</span>
                <span className="block text-[13px] text-slate-600">
                  <Name person={post.author} className="font-medium" />
                </span>
              </>
            ) : (
              <Name person={post.author} />
            )}
          </p>
          <p className="text-xs text-slate-500 select-none">{post.sponsored ? "Được tài trợ" : post.time} · 🌐</p>
        </div>
        <CheckButton text={postText(post)} links={post.link ? [post.link] : []} />
      </header>

      <p className="px-4 pt-2 pb-3 text-[15px] leading-relaxed whitespace-pre-line">
        {post.text}
        {post.link && (
          <>
            {" "}
            <FakeLink link={post.link} />
          </>
        )}
      </p>

      {post.image && <PostImage image={post.image} />}

      <footer className="select-none">
        <div className="flex justify-between px-4 py-2 text-xs text-slate-500">
          <span>👍❤️ {formatCount(post.reactions)}</span>
          <span>
            {post.comments.length > 0 ? `${post.comments.length} bình luận · ` : ""}
            {formatCount(post.shares)} lượt chia sẻ
          </span>
        </div>
        <div className="mx-4 grid grid-cols-3 border-t border-slate-100 py-1 text-sm font-medium text-slate-600">
          <span className="rounded-md py-1.5 text-center hover:bg-slate-100">Thích</span>
          <button type="button" onClick={() => setShowComments((s) => !s)} className="rounded-md py-1.5 hover:bg-slate-100">
            Bình luận
          </button>
          <span className="rounded-md py-1.5 text-center hover:bg-slate-100">Chia sẻ</span>
        </div>
      </footer>

      {showComments && post.comments.length > 0 && (
        <ul className="flex flex-col gap-2 border-t border-slate-100 px-4 py-3">
          {post.comments.map((c) => (
            <CommentRow key={c.id} c={c} />
          ))}
        </ul>
      )}
    </Card>
  );
}

export function FeedView() {
  return (
    <>
      <Composer />
      <Stories />
      {FEED.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </>
  );
}

function Stories() {
  const tones = ["from-pink-400 to-rose-500", "from-sky-400 to-indigo-500", "from-amber-300 to-orange-500", "from-emerald-300 to-teal-500"];
  const names = ["Minh Anh", "Tuấn Lê", "Thu Hà", "Lan Phạm"];
  return (
    <div className="flex gap-2 overflow-x-auto select-none" aria-hidden>
      {names.map((n, i) => (
        <div key={n} className={`flex h-36 w-24 shrink-0 items-end rounded-xl bg-gradient-to-b ${tones[i]} p-2 text-xs font-semibold text-white shadow-sm`}>
          {n}
        </div>
      ))}
    </div>
  );
}

export function GroupsView() {
  const groups = [...new Set(GROUPS.map((p) => p.group ?? ""))];
  return (
    <>
      <section className="rounded-xl bg-white p-3 shadow-sm select-none">
        <p className="mb-2 text-sm font-semibold text-slate-700">Nhóm của bạn</p>
        <div className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <span key={g} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              {g}
            </span>
          ))}
        </div>
      </section>
      {GROUPS.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </>
  );
}
