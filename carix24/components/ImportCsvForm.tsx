"use client";
import { useActionState } from "react";
import { importDraftsAction, type ImportState } from "@/app/actions/dealer";
export default function ImportCsvForm() {
  const [s, action, pending] = useActionState(importDraftsAction, {} as ImportState);
  return (
    <details className="rounded-xl border bg-white p-4" data-testid="import-panel"><summary className="cursor-pointer font-semibold">Import cars from a CSV file</summary>
      <form action={action} className="mt-3 space-y-3 text-sm"><p className="text-slate-600">Each valid row becomes a draft. You then add photos and documents and submit. <a href="/api/v1/dealer/inventory?template=1" className="font-semibold text-brand-dark underline">Download the template</a>.</p>
        <input type="file" name="file" accept=".csv,text/csv" required aria-label="CSV file" /> <button disabled={pending} className="rounded-lg bg-brand px-4 py-1.5 font-semibold text-white disabled:opacity-60">{pending ? "Importing…" : "Import"}</button>
        {s.error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-red-700">{s.error}</p>}
        {s.created !== undefined && <div data-testid="import-result"><p className="rounded-lg bg-green-50 p-2 text-green-800">{s.created} of {s.totalRows} rows imported as drafts.</p>{!!s.errors?.length && <ul className="mt-2 space-y-1 text-red-700">{s.errors.map((e) => <li key={e.line}>Line {e.line}: {e.message}</li>)}</ul>}</div>}</form></details>
  );
}
