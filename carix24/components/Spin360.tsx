"use client";
import { useEffect, useRef, useState } from "react";
/** 360° viewer: drag (or use the slider / arrow keys) to turn the car. Frames are preloaded after the first paint. */
export default function Spin360({ frames, title }: { frames: string[]; title: string }) {
  const [i, setI] = useState(0); const drag = useRef<{ x: number; start: number } | null>(null);
  useEffect(() => { const t = setTimeout(() => frames.forEach((u) => { const im = new Image(); im.src = u; }), 300); return () => clearTimeout(t); }, [frames]);
  const set = (n: number) => setI(((n % frames.length) + frames.length) % frames.length);
  return (
    <section aria-labelledby="spin-h" data-testid="spin360">
      <h2 id="spin-h" className="mb-2 text-lg font-bold">360° view</h2>
      <div className="select-none overflow-hidden rounded-2xl border bg-slate-50" style={{ touchAction: "pan-y" }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, start: i }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (drag.current) set(drag.current.start - Math.round((e.clientX - drag.current.x) / 14)); }} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
        <img src={frames[i]} alt={`${title}, 360 degree view, frame ${i + 1} of ${frames.length}`} draggable={false} className="mx-auto h-64 w-full cursor-grab object-contain sm:h-80" />
      </div>
      <label className="mt-2 block text-sm text-slate-600">Drag the car or use the slider<input type="range" min={0} max={frames.length - 1} value={i} onChange={(e) => setI(+e.target.value)} onKeyDown={(e) => { if (e.key === "ArrowRight") set(i + 1); }} aria-label="Rotate car" className="w-full accent-green-600" /></label>
    </section>
  );
}
