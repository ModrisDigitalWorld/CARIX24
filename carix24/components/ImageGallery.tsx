"use client";
import { useState } from "react";
export default function ImageGallery({ images, title }: { images: { url: string; category: string }[]; title: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="flex h-72 items-center justify-center rounded-2xl border bg-slate-100 text-slate-400">Photos coming soon</div>;
  return (
    <div>
      <div className="relative flex h-72 items-center justify-center overflow-hidden rounded-2xl border bg-slate-50 sm:h-96">
        <img src={images[i].url} alt={`${title} – ${images[i].category}`} className="h-full w-full object-contain" />
        {images.length > 1 && <>
          <button onClick={() => setI((i - 1 + images.length) % images.length)} aria-label="Previous photo" className="absolute left-2 rounded-full bg-white/90 px-3 py-2 shadow">‹</button>
          <button onClick={() => setI((i + 1) % images.length)} aria-label="Next photo" className="absolute right-2 rounded-full bg-white/90 px-3 py-2 shadow">›</button>
          <span className="absolute bottom-2 right-2 rounded-full bg-slate-900/70 px-2 py-0.5 text-xs text-white">{i + 1} / {images.length}</span></>}
      </div>
      {images.length > 1 && <ul className="mt-2 flex gap-2 overflow-x-auto">{images.map((im, k) => (
        <li key={im.url}><button onClick={() => setI(k)} aria-label={`Show ${im.category} photo`} className={`h-16 w-24 overflow-hidden rounded-lg border-2 bg-slate-50 ${k === i ? "border-brand" : "border-transparent"}`}><img src={im.url} alt="" loading="lazy" className="h-full w-full object-cover" /></button></li>))}</ul>}
    </div>
  );
}
