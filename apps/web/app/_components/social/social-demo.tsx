"use client";

import { useEffect, useMemo, useState } from "react";
import { CONTACTS, ME, THREADS, allCases, type Tab } from "@/lib/demo-content";
import { ShieldIcon } from "../overlay/shield-logo";
import { FeedView, GroupsView } from "./feed";
import { MarketView, VideoView } from "./market-video";
import { MessagesView, PhoneView } from "./messages-phone";
import { Avatar } from "./parts";

/** Gói tiện ích bản gọi máy chủ này, đặt trong apps/web/public. */
const EXTENSION_ZIP = "/MoSafeMe-extension.zip";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "feed", label: "Bảng tin", icon: "🏠" },
  { id: "groups", label: "Nhóm", icon: "👥" },
  { id: "market", label: "Chợ", icon: "🛒" },
  { id: "videos", label: "Video", icon: "▶️" },
  { id: "messages", label: "Tin nhắn", icon: "💬" },
  { id: "phone", label: "SMS & Email", icon: "📱" },
];

/**
 * Mạng xã hội giả lập để thử MoSafeMe như khi dùng tiện ích trên trang thật: bảng tin, nhóm, chợ,
 * video, tin nhắn và một điện thoại mô phỏng. Giờ, nút bấm, số lượt thích để `select-none` để không
 * lẫn vào đoạn bôi đen.
 */
export function SocialDemo() {
  const [tab, setTab] = useState<Tab>("feed");
  const [threadId, setThreadId] = useState(THREADS[0]?.id ?? "");
  const [focus, setFocus] = useState<string | null>(null);
  const presenter = usePresenterMode();

  // Sau khi chuyển mục, cuộn tới tình huống được chọn và tô sáng một lúc.
  useEffect(() => {
    if (!focus) return;
    const el = document.getElementById(focus);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("ring-4", "ring-amber-300");
    const t = window.setTimeout(() => el.classList.remove("ring-4", "ring-amber-300"), 2200);
    return () => window.clearTimeout(t);
  }, [focus, tab, threadId]);

  const goTo = (caseTab: Tab, id: string) => {
    setTab(caseTab);
    if (caseTab === "messages") setThreadId(id);
    setFocus(null);
    window.setTimeout(() => setFocus(id), 50);
  };

  return (
    <div className="min-h-screen bg-[#eef0f3]">
      <TopBar tab={tab} onTab={setTab} />
      <DemoNotice />
      <div className="mx-auto grid max-w-[1400px] gap-6 px-3 py-4 sm:px-4 lg:grid-cols-[220px_minmax(0,680px)] lg:justify-center xl:grid-cols-[240px_minmax(0,680px)_300px] xl:justify-between">
        <LeftNav tab={tab} onTab={setTab} />
        <main className="flex min-w-0 flex-col gap-4">
          {tab === "feed" && <FeedView />}
          {tab === "groups" && <GroupsView />}
          {tab === "market" && <MarketView />}
          {tab === "videos" && <VideoView />}
          {tab === "messages" && <MessagesView threadId={threadId} onSelect={setThreadId} />}
          {tab === "phone" && <PhoneView />}
        </main>
        <RightRail />
      </div>
      {presenter && <PresenterGuide onPick={goTo} />}
    </div>
  );
}

function TopBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white select-none">
      <div className="flex h-14 items-center gap-3 px-4">
        <div className="flex size-9 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white">k</div>
        <span className="hidden font-semibold text-slate-800 sm:block">Kết Nối</span>
        <div className="ml-2 hidden h-9 w-56 items-center rounded-full bg-slate-100 px-4 text-sm text-slate-400 xl:flex">Tìm kiếm trên Kết Nối</div>
        <nav className="mx-auto hidden h-full items-stretch md:flex" aria-label="Mục chính">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onTab(t.id)}
              aria-current={tab === t.id}
              title={t.label}
              className={`flex w-20 flex-col items-center justify-center border-b-[3px] text-[11px] lg:w-24 ${
                tab === t.id ? "border-indigo-600 font-semibold text-indigo-700" : "border-transparent text-slate-500 hover:bg-slate-50"
              }`}
            >
              <span className="text-lg leading-none" aria-hidden>
                {t.icon}
              </span>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <span className="relative flex size-9 items-center justify-center rounded-full bg-slate-100 text-base" aria-hidden>
            🔔
            <span className="absolute -top-0.5 -right-0.5 rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">9</span>
          </span>
          <Avatar person={ME} size="size-9" />
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-2 py-1 md:hidden" aria-label="Mục chính">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onTab(t.id)}
            aria-current={tab === t.id}
            className={`shrink-0 rounded-full px-3 py-1 text-xs ${tab === t.id ? "bg-indigo-600 font-semibold text-white" : "bg-slate-100 text-slate-600"}`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </nav>
    </header>
  );
}

function DemoNotice() {
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-[13px] text-amber-900">
      <ShieldIcon className="mr-1 inline size-4 align-[-3px]" />
      Đây là <b>mạng xã hội giả lập</b>, mọi tên, số điện thoại, số tài khoản là <b>dữ liệu minh hoạ</b>. Bôi đen chữ bất kỳ rồi
      bấm <b>biểu tượng khiên</b> ở cuối đoạn, hoặc bấm nút <b>Kiểm tra</b> trên từng bài.{" "}
      <a href={EXTENSION_ZIP} download className="font-semibold whitespace-nowrap text-[#a50064] underline">
        Tải tiện ích Chrome/Edge
      </a>
    </div>
  );
}

function LeftNav({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <nav className="sticky top-32 hidden h-fit flex-col gap-1 select-none lg:flex" aria-label="Lối tắt">
      <div className="flex items-center gap-3 rounded-lg px-2 py-2">
        <Avatar person={ME} size="size-8" />
        <span className="text-sm font-medium">Bạn</span>
      </div>
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onTab(t.id)}
          aria-current={tab === t.id}
          className={`flex items-center gap-3 rounded-lg px-2 py-2 text-left text-sm ${tab === t.id ? "bg-indigo-50 font-semibold text-indigo-700" : "text-slate-700 hover:bg-slate-200/60"}`}
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-slate-200 text-base" aria-hidden>
            {t.icon}
          </span>
          {t.label}
        </button>
      ))}
    </nav>
  );
}

/**
 * Chế độ trình bày: mở trang với `?trinh-bay` hoặc bấm Alt + G. Chỉ người trình bày dùng để nhảy nhanh
 * tới bài; giao diện thường không hiện, để trang giống mạng xã hội thật chứ không giống kịch bản.
 */
function usePresenterMode(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(new URLSearchParams(window.location.search).has("trinh-bay"));
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "g") setOn((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return on;
}

/** Danh sách bài để người trình bày bấm tới nhanh. Tên trung tính, không lộ kết quả. */
function PresenterGuide({ onPick }: { onPick: (tab: Tab, id: string) => void }) {
  const [open, setOpen] = useState(true);
  const groups = useMemo(() => {
    const cases = allCases();
    return TABS.map((t) => ({ tab: t, cases: cases.filter((c) => c.tab === t.id) })).filter((g) => g.cases.length > 0);
  }, []);
  return (
    <aside className="fixed bottom-3 left-3 z-40 w-64 rounded-xl border border-slate-200 bg-white/95 shadow-xl backdrop-blur select-none" aria-label="Bảng người trình bày">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-slate-600">
        Trình bày ({groups.reduce((n, g) => n + g.cases.length, 0)} bài)
        <span aria-hidden>{open ? "–" : "+"}</span>
      </button>
      {open && (
        <div className="max-h-[60vh] overflow-y-auto border-t border-slate-100 px-2 pb-2">
          {groups.map((g) => (
            <div key={g.tab.id} className="mt-1.5">
              <p className="px-1 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                {g.tab.icon} {g.tab.label}
              </p>
              <ul>
                {g.cases.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => onPick(c.tab, c.id)} className="w-full rounded-md px-2 py-0.5 text-left text-xs text-slate-700 hover:bg-indigo-50 hover:text-indigo-700">
                      {c.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="mt-2 px-1 text-[10px] text-slate-400">Alt + G để ẩn hoặc hiện bảng này.</p>
        </div>
      )}
    </aside>
  );
}

/** Cột phải như mạng xã hội thật: quảng cáo bên lề, sinh nhật, người liên hệ. */
function RightRail() {
  return (
    <aside className="hidden flex-col gap-3 select-none xl:flex">
      <section className="rounded-xl bg-white p-3 shadow-sm">
        <p className="mb-2 text-sm font-semibold text-slate-500">Được tài trợ</p>
        <div className="flex gap-3">
          <div className="size-16 shrink-0 rounded-lg bg-gradient-to-br from-sky-300 to-indigo-400" aria-hidden />
          <div className="text-[13px]">
            <p className="font-semibold">Khoá học tiếng Anh giao tiếp</p>
            <p className="text-slate-500">Học thử miễn phí 7 ngày tại trung tâm gần bạn.</p>
          </div>
        </div>
      </section>
      <section className="rounded-xl bg-white p-3 shadow-sm text-[13px]">
        <p className="mb-1 text-sm font-semibold text-slate-500">Sinh nhật</p>
        🎂 Hôm nay là sinh nhật của <b>Minh Anh</b> và 2 người khác.
      </section>
      <section className="rounded-xl bg-white p-3 shadow-sm">
        <p className="mb-1 text-sm font-semibold text-slate-500">Người liên hệ</p>
        {CONTACTS.map((c) => (
          <div key={c.name} className="flex items-center gap-2 rounded-lg px-1 py-1.5 text-[13px] hover:bg-slate-100">
            <span className="relative">
              <Avatar person={c} size="size-8" />
              <span className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-white bg-emerald-500" aria-hidden />
            </span>
            {c.name}
          </div>
        ))}
      </section>
      <HowToCard />
    </aside>
  );
}

const HOW_TO_STEPS = [
  <>Bôi đen chữ bất kỳ rồi bấm <b>biểu tượng khiên</b> hiện ở cuối đoạn.</>,
  <>Bấm <b>Kiểm tra</b> trên bài đăng, bình luận hoặc cuộc trò chuyện.</>,
  <>Ảnh và mã QR: bấm <b>Kiểm tra ảnh</b>, dán ảnh vào ô đầu trang, hoặc <b>Alt + A</b> để chụp vùng.</>,
  <>Bấm vào kết quả để xem bằng chứng: số đã bị cảnh báo, link, kịch bản lừa đảo đã biết.</>,
];

/** Thẻ hướng dẫn dính ở cột phải khi cuộn. Chỉ nói cách dùng, không liệt kê tình huống. */
function HowToCard() {
  const [open, setOpen] = useState(true);
  return (
    <section className="sticky top-32 rounded-xl bg-white p-3 shadow-sm text-[13px]" aria-label="Cách dùng MoSafeMe">
      <div className="flex items-center gap-2">
        <ShieldIcon className="size-5" />
        <p className="flex-1 text-sm font-semibold text-slate-700">Cách dùng MoSafeMe</p>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="rounded px-1.5 text-xs text-slate-500 hover:bg-slate-100">
          {open ? "Ẩn" : "Hiện"}
        </button>
      </div>
      {open && (
        <>
          <ol className="mt-2 flex flex-col gap-1.5">
            {HOW_TO_STEPS.map((step, i) => (
              <li key={i} className="flex gap-2 leading-snug text-slate-700">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[11px] font-semibold text-indigo-700">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <div className="mt-2.5 flex flex-col gap-1 border-t border-slate-100 pt-2 text-xs">
            <p>
              🔴 <b>Nguy hiểm</b>: có bằng chứng đo được hoặc có nguồn.
            </p>
            <p>
              🟡 <b>Đáng ngờ</b>: có dấu hiệu, nên hỏi lại người quen.
            </p>
            <p>
              ⚪ <b>Chưa thấy dấu hiệu</b>: không có nghĩa là an toàn.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
