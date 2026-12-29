import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { cmsPages, seoMetadata } from "@/db/schema";
export const getCmsPage = async (slug: string) => (await db.select().from(cmsPages).where(and(eq(cmsPages.slug, slug), eq(cmsPages.status, "published"))))[0] ?? null;
export const getSeo = async (path: string) => (await db.select().from(seoMetadata).where(eq(seoMetadata.path, path)))[0] ?? null;
export const publishedCmsSlugs = async () => (await db.select({ s: cmsPages.slug }).from(cmsPages).where(eq(cmsPages.status, "published"))).map((r) => r.s);
