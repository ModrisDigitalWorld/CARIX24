import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PAGES } from "@/config/pages";
import { parseContent } from "@/lib/cms-format";
import { withSeo } from "@/lib/seo";
import { getCmsPage } from "@/modules/cms/cms.service";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ page: string }> };
/** A published CMS page wins; otherwise the built-in page of the same name; otherwise 404. */
async function load(slug: string) {
  const cms = await getCmsPage(slug).catch(() => null);
  if (cms) return { title: cms.title, description: cms.description ?? undefined, blocks: parseContent(cms.content), sections: null };
  const p = PAGES[slug]; return p ? { title: p.title, description: p.description, blocks: null, sections: p.sections } : null;
}
export async function generateMetadata({ params }: Ctx): Promise<Metadata> {
  const { page } = await params; const p = await load(page); if (!p) return { robots: { index: false } };
  return withSeo(`/${page}`, { title: p.title, description: p.description, alternates: { canonical: `/${page}` } });
}
export default async function InfoPage({ params }: Ctx) {
  const { page } = await params; const p = await load(page); if (!p) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs font-semibold uppercase tracking-wide text-slate-500"><Link href="/" className="hover:underline">Home</Link> › {p.title}</nav>
      <h1 className="mb-6 text-3xl font-bold">{p.title}</h1>
      {p.sections?.map((s) => <section key={s.h} className="mb-6"><h2 className="mb-1 text-lg font-bold">{s.h}</h2><p className="leading-relaxed text-slate-700">{s.p}</p></section>)}
      {p.blocks?.map((b, i) => b.type === "h" ? <h2 key={i} className="mb-1 mt-6 text-lg font-bold">{b.text}</h2> : b.type === "ul" ? <ul key={i} className="mb-4 list-inside list-disc space-y-1 text-slate-700">{b.items.map((x) => <li key={x}>{x}</li>)}</ul> : <p key={i} className="mb-4 leading-relaxed text-slate-700">{b.text}</p>)}
      {page === "contact" && <p className="mt-8"><Link href="/support" className="rounded-lg bg-brand px-5 py-2 font-semibold text-white">Open a support ticket</Link></p>}
    </article>
  );
}
