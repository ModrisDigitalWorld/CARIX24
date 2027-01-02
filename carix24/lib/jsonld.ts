/** Structured data built only from real listing values (no invented ratings or availability). */
export function vehicleJsonLd(v: { name: string; url: string; image?: string; brand: string; model: string; year: number; km: string | undefined; fuel: string; transmission: string; colour?: string | null; price: number; description?: string | null }) {
  return {
    "@context": "https://schema.org", "@type": "Car", name: v.name, url: v.url, ...(v.image && { image: v.image }), ...(v.description && { description: v.description }),
    brand: { "@type": "Brand", name: v.brand }, model: v.model, vehicleModelDate: String(v.year), itemCondition: "https://schema.org/UsedCondition",
    mileageFromOdometer: { "@type": "QuantitativeValue", value: v.km, unitCode: "KMT" }, fuelType: v.fuel, vehicleTransmission: v.transmission, ...(v.colour && { color: v.colour }),
    ...(v.price > 0 && { offers: { "@type": "Offer", price: String(v.price), priceCurrency: "INR", availability: "https://schema.org/InStock", url: v.url } })
  };
}
export const breadcrumbJsonLd = (items: { name: string; url: string }[]) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.url })) });
/** Serialises for an inline <script>; "<" is escaped so listing text can never close the tag. */
export const safeJson = (o: unknown) => JSON.stringify(o).replace(/</g, "\\u003c");
