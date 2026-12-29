type Insp = { score: number; summary: string | null; createdAt: Date; sections: { section: string; items: { name: string; result: "ok" | "attention" | "fail"; note: string | null }[] }[] };
const mark = { ok: ["✓", "Passed", "text-green-700"], attention: ["!", "Needs attention", "text-amber-700"], fail: ["✗", "Failed", "text-red-700"] } as const;
export default function InspectionReport({ inspection: i }: { inspection: Insp }) {
  const tone = i.score >= 80 ? "bg-green-100 text-green-800" : i.score >= 60 ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800";
  return (
    <section className="rounded-2xl border bg-white p-5" aria-labelledby="qr-h" data-testid="quality-report">
      <div className="mb-3 flex items-center gap-4"><div className={`flex h-16 w-16 items-center justify-center rounded-full text-xl font-bold ${tone}`} aria-label={`Quality score ${i.score} out of 100`}>{i.score}</div>
        <div><h2 id="qr-h" className="text-lg font-bold">Carix24 quality report</h2><p className="text-xs text-slate-500">Inspected {i.createdAt.toLocaleDateString("en-IN")}</p></div></div>
      {i.summary && <p className="mb-3 text-sm text-slate-700">{i.summary}</p>}
      <div className="grid gap-4 sm:grid-cols-2">{i.sections.map((g) => <div key={g.section}><h3 className="mb-1 font-semibold">{g.section}</h3><ul className="space-y-1 text-sm">{g.items.map((it) => <li key={it.name}><span className={mark[it.result][2]} aria-label={mark[it.result][1]}>{mark[it.result][0]}</span> {it.name}{it.note && <span className="text-slate-500"> – {it.note}</span>}</li>)}</ul></div>)}</div>
    </section>
  );
}
