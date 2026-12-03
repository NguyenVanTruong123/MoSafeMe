"use client";

import { useRef, type ReactNode } from "react";
import type { Link, Person } from "@/lib/demo-content";
import { ShieldIcon } from "../overlay/shield-logo";
import { useScamLens } from "../overlay/scamlens-overlay";
import { anchorFromElement } from "../overlay/selection";

export function Avatar({ person, size = "size-10" }: { person: Person; size?: string }) {
  return (
    <div
      aria-hidden
      className={`${size} ${person.color} flex shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white select-none`}
    >
      {person.name.charAt(0)}
    </div>
  );
}

export function Name({ person, className = "" }: { person: Person; className?: string }) {
  return (
    <span className={`font-semibold ${className}`}>
      {person.name}
      {person.verified && (
        <span className="ml-1 inline-flex size-3.5 items-center justify-center rounded-full bg-blue-500 align-[-1px] text-[9px] text-white select-none" title="Trang đã xác minh (giả lập)">
          ✓
        </span>
      )}
    </span>
  );
}

export function Card({ children, id, className = "" }: { children: ReactNode; id?: string; className?: string }) {
  return (
    <article id={id} data-case={id} className={`scroll-mt-24 rounded-xl bg-white shadow-sm transition-shadow ${className}`}>
      {children}
    </article>
  );
}

export function formatCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1).replace(".", ",")}K` : String(n);
}

/** Link giả lập: hiện chữ, giữ địa chỉ thật trong href để MoSafeMe đọc được, không cho mở. */
export function FakeLink({ link }: { link: Link }) {
  return (
    <a
      href={link.href}
      onClick={(e) => e.preventDefault()}
      draggable={false}
      rel="noopener noreferrer"
      title="Trang giả lập không mở link"
      className="break-all text-indigo-600 underline"
    >
      {link.text}
    </a>
  );
}

/**
 * Nút kiểm tra nhanh cả bài, thay cho việc bôi đen. Cách bôi đen rồi bấm khiên vẫn dùng được như
 * trên trang thật.
 */
export function CheckButton({ text, links = [], label = "Kiểm tra", compact = false }: { text: string; links?: Link[]; label?: string; compact?: boolean }) {
  const { analyze } = useScamLens();
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => ref.current && analyze(text, anchorFromElement(ref.current), links)}
      className={`flex shrink-0 items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 font-semibold text-indigo-700 select-none hover:bg-indigo-100 ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
    >
      <ShieldIcon className={compact ? "size-3" : "size-3.5"} />
      {label}
    </button>
  );
}

/** Kiểm tra một ảnh có sẵn trên trang (mã QR người bán gửi…). */
export function CheckImageButton({ src, label = "Kiểm tra ảnh này" }: { src: string; label?: string }) {
  const { checkImage } = useScamLens();
  const ref = useRef<HTMLButtonElement>(null);
  const run = async () => {
    const res = await fetch(src);
    if (res.ok && ref.current) checkImage(await res.blob(), anchorFromElement(ref.current));
  };
  return (
    <button
      ref={ref}
      type="button"
      onClick={run}
      className="flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 select-none hover:bg-indigo-100"
    >
      <ShieldIcon className="size-3.5" />
      {label}
    </button>
  );
}
