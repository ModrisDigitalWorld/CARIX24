import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SellWizard, { type Initial } from "@/components/SellWizard";
import { requireUser } from "@/lib/session";
import { activeBrands, activeHubs, modelsByBrand, variantsByModel } from "@/modules/catalog/catalog.lookup";
import { getDraft } from "@/modules/sell/sell.service";
export const metadata: Metadata = { title: "List your car", robots: { index: false } };
export const dynamic = "force-dynamic";
const str = (v: unknown) => (v == null ? "" : String(v));
export default async function NewListing({ searchParams }: { searchParams: Promise<{ draft?: string }> }) {
  const { user, roles } = await requireUser(); const id = (await searchParams).draft ?? "";
  if (!roles.some((r) => r === "seller" || r === "dealer")) redirect("/sell-car?notice=role");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/sell-car");
  const d = await getDraft(user.id, id).catch(() => null); if (!d) redirect("/sell-car");
  const x = d.data as Record<string, any>;
  const fields: Record<string, string> = {}; for (const k of ["brandId", "modelId", "variantId", "manufacturingYear", "registrationYear", "registrationNumber", "kmDriven", "ownershipCount", "colour", "insuranceType", "insuranceValidUntil", "expectedPrice", "city", "hubId", "description"]) fields[k] = str(x[k]);
  fields.features = Array.isArray(x.features) ? x.features.join("\n") : "";
  const [brands, hubs, models0, variants0] = await Promise.all([activeBrands(), activeHubs(), fields.brandId ? modelsByBrand(fields.brandId) : [], fields.modelId ? variantsByModel(fields.modelId) : []]);
  const initial: Initial = { fields, photos: x.photos ?? [], docs: (x.documents ?? []).map((q: any) => ({ kind: q.kind, size: q.size })) };
  return <SellWizard draftId={id} initial={initial} brands={brands} hubs={hubs} models0={models0} variants0={variants0} dashboardHref={roles.includes("dealer") ? "/dealer/dashboard" : "/seller/dashboard"} editing={!!x.editing} />;
}
