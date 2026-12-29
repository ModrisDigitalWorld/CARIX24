import "server-only";
import type { Metadata } from "next";
import { getSeo } from "@/modules/cms/cms.service";
/** Applies an admin-defined SEO override (title, description, noindex) for a path on top of the page's own metadata. */
export async function withSeo(path: string, base: Metadata): Promise<Metadata> {
  const s = await getSeo(path).catch(() => null); if (!s) return base;
  return { ...base, ...(s.metaTitle && { title: { absolute: s.metaTitle }, openGraph: { ...(base.openGraph ?? {}), title: s.metaTitle } }), ...(s.metaDescription && { description: s.metaDescription }), ...(s.noindex && { robots: { index: false, follow: false } }) };
}
