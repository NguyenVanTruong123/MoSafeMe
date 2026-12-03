"use client";

import { MARKET, VIDEOS, listingText, videoText } from "@/lib/demo-content";
import { Avatar, Card, CheckButton, CheckImageButton, FakeLink, Name } from "./parts";

export function MarketView() {
  return (
    <>
      <section className="rounded-xl bg-white p-3 shadow-sm select-none">
        <p className="text-lg font-bold">Chợ</p>
        <p className="text-sm text-slate-500">Mua bán đồ quanh bạn. Đừng chuyển cọc trước khi chắc chắn người bán có thật.</p>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        {MARKET.map((l) => (
          <Card key={l.id} id={l.id} className="flex flex-col overflow-hidden">
            <div className={`flex aspect-[4/3] items-end bg-gradient-to-br ${l.tone} p-3 select-none`} role="img" aria-label={l.itemTitle}>
              <span className="rounded bg-black/35 px-2 py-0.5 text-xs font-semibold text-white">{l.place}</span>
            </div>
            <div className="flex flex-1 flex-col gap-2 p-3">
              <p className="text-lg font-bold">{l.price}</p>
              <p className="text-[15px] font-semibold leading-snug">{l.itemTitle}</p>
              <p className="text-sm leading-relaxed text-slate-700">{l.text}</p>
              {l.qr && (
                <figure className="flex items-center gap-3 rounded-lg border border-slate-200 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.qr.src} alt={l.qr.alt} className="size-24 select-none" />
                  <figcaption className="flex flex-col items-start gap-2 text-xs text-slate-500 select-none">
                    {l.qr.alt}
                    <CheckImageButton src={l.qr.src} label="Kiểm tra mã QR" />
                  </figcaption>
                </figure>
              )}
              <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-2">
                <Avatar person={l.seller} size="size-7" />
                <Name person={l.seller} className="min-w-0 flex-1 truncate text-[13px]" />
                <CheckButton text={listingText(l)} />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

export function VideoView() {
  return (
    <>
      {VIDEOS.map((v) => (
        <Card key={v.id} id={v.id} className="overflow-hidden">
          <div className={`relative flex aspect-video items-center justify-center bg-gradient-to-br ${v.tone} select-none`} role="img" aria-label={v.videoTitle}>
            <span className="flex size-16 items-center justify-center rounded-full bg-black/40 text-2xl text-white" aria-hidden>
              ▶
            </span>
            <span className="absolute right-2 bottom-2 rounded bg-black/60 px-1.5 text-xs text-white">12:48</span>
          </div>
          <div className="flex gap-3 p-4">
            <Avatar person={v.channel} />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold leading-snug">{v.videoTitle}</p>
              <p className="text-xs text-slate-500 select-none">
                <Name person={v.channel} className="font-medium" /> · {v.views}
              </p>
              <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm leading-relaxed text-slate-700">
                {v.text}
                {v.link && (
                  <>
                    {" "}
                    <FakeLink link={v.link} />
                  </>
                )}
              </p>
            </div>
            <CheckButton text={videoText(v)} links={v.link ? [v.link] : []} />
          </div>
        </Card>
      ))}
    </>
  );
}
