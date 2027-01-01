import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useDetailQuery, useSaveMutation } from "../store/api";

export default function CmsEditor() {
  const { id = "" } = useParams();
  const { data, isLoading, isError } = useDetailQuery({ endpoint: "/cms-pages", id });
  const [save, { isLoading: saving }] = useSaveMutation();
  const [f, setF] = useState({ title: "", slug: "", description: "", content: "", status: "draft" });
  useEffect(() => { const p = data?.data; if (p) setF({ title: p.title, slug: p.slug, description: p.description ?? "", content: p.content, status: p.status }); }, [data]);
  if (isLoading) return <p>Loading…</p>;
  if (isError) return <p className="text-red-600">Could not load this page. <Link to="/cms" className="underline">Back</Link></p>;
  const submit = async (status?: string) => {
    try { await save({ endpoint: "/cms-pages", id, method: "PATCH", body: { ...f, description: f.description || undefined, ...(status && { status }) } }).unwrap(); toast.success(status === "published" ? "Published" : "Saved"); if (status) setF({ ...f, status }); }
    catch (e: any) { toast.error(e?.data?.message ?? "Could not save"); }
  };
  const inp = "w-full rounded-lg border px-3 py-2 text-sm";
  return (
    <section className="space-y-4">
      <Link to="/cms" className="text-sm text-slate-500 underline">← CMS pages</Link>
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Edit page</h1><span className="text-sm capitalize text-slate-500">Status: {f.status}</span></div>
      <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
        <input aria-label="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={inp} placeholder="Title" />
        <input aria-label="Address" value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} className={inp} placeholder="Address (slug)" />
        <input aria-label="Description" value={f.description} maxLength={200} onChange={(e) => setF({ ...f, description: e.target.value })} className={inp} placeholder="Short description for search engines" />
        <textarea aria-label="Content" value={f.content} rows={14} maxLength={20000} onChange={(e) => setF({ ...f, content: e.target.value })} className={`${inp} font-mono`} placeholder={"## Heading\n\nA paragraph of text.\n\n- bullet one\n- bullet two"} />
        <p className="text-xs text-slate-500">Formatting: <code>## Heading</code>, lines starting with <code>- </code> for bullets, a blank line between paragraphs. HTML is not interpreted.</p>
        <div className="flex gap-2"><button disabled={saving} onClick={() => submit()} className="rounded-lg border px-4 py-2 text-sm font-semibold">Save</button>
          {f.status === "published" ? <button disabled={saving} onClick={() => submit("draft")} className="rounded-lg border px-4 py-2 text-sm font-semibold">Unpublish</button> : <button disabled={saving} onClick={() => submit("published")} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">Save & publish</button>}</div>
      </div>
    </section>
  );
}
