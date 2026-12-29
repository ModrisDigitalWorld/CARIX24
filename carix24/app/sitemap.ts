import type { MetadataRoute } from "next";
import { CITIES, SITE } from "@/config/site";
import { PAGES } from "@/config/pages";
import { publishedCmsSlugs } from "@/modules/cms/cms.service";
import { publishedSlugs } from "@/modules/vehicles/vehicles.details";
/** Generated per request: a build-time sitemap would be missing every car published after the deploy. */
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = ["", "/buy-cars", "/used-car-brands", ...Object.keys(PAGES).map((p) => `/${p}`), ...CITIES.map((c) => `/used-cars/${c.slug}`)];
  const cars = await publishedSlugs().catch(() => []), pages = await publishedCmsSlugs().catch(() => []);
  return [...new Set([...paths, ...pages.map((s) => `/${s}`)]), ...cars.map((s) => `/cars/${s}`)].map((p) => ({ url: `${SITE.url}${p}`, lastModified: new Date() }));
}
