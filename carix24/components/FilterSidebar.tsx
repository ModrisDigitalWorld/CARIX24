import { BODY_TYPES, COLOURS, FUELS, KMS, SELLER_TYPES, SORTS, TRANSMISSIONS, YEARS } from "@/config/site";
import { capitalise } from "@/lib/format";
import type { Filters } from "@/modules/vehicles/vehicles.filters";

const Group = ({ title, children }: { title: string; children: React.ReactNode }) => <fieldset className="border-b py-3"><legend className="mb-2 text-sm font-bold">{title}</legend><div className="space-y-1 text-sm">{children}</div></fieldset>;
const Opt = ({ type, name, value, checked, label }: { type: "checkbox" | "radio"; name: string; value: string | number; checked: boolean; label: string }) =>
  <label className="flex items-center gap-2"><input type={type} name={name} value={value} defaultChecked={checked} className="accent-green-600" /> {label}</label>;

/** Plain GET form: filters live in the URL, work without JavaScript and are crawlable. */
export default function FilterSidebar({ f, action, brands, hubs }: { f: Filters; action: string; brands: { slug: string; name: string; count: number }[]; hubs: { id: string; name: string }[] }) {
  return (
    <form action={action} method="get" className="rounded-2xl border bg-white p-4" aria-label="Filters">
      <div className="flex items-center justify-between"><h2 className="font-bold">Filters</h2><a href={action} className="text-sm font-semibold text-brand-dark">Reset all</a></div>
      {f.q && <input type="hidden" name="q" value={f.q} />}
      <Group title="Sort by"><select name="sort" defaultValue={f.sort} className="w-full rounded-lg border px-2 py-1.5">{SORTS.map((s) => <option key={s} value={s}>{{ relevance: "Relevance", price_asc: "Price: low to high", price_desc: "Price: high to low", newest: "Newest first", popular: "Popularity" }[s]}</option>)}</select></Group>
      <Group title="Price range (₹)"><div className="flex gap-2"><input name="priceMin" type="number" min={0} placeholder="Min" defaultValue={f.priceMin} className="w-full rounded-lg border px-2 py-1.5" aria-label="Minimum price" /><input name="priceMax" type="number" min={0} placeholder="Max" defaultValue={f.priceMax} className="w-full rounded-lg border px-2 py-1.5" aria-label="Maximum price" /></div></Group>
      <Group title="Brands">{brands.slice(0, 12).map((b) => <Opt key={b.slug} type="checkbox" name="brand" value={b.slug} checked={f.brands.includes(b.slug)} label={`${b.name} (${b.count})`} />)}{!brands.length && <p className="text-slate-500">No brands yet</p>}</Group>
      <Group title="Year">{YEARS.map((y) => <Opt key={y} type="radio" name="yearMin" value={y} checked={f.yearMin === y} label={`${y} & above`} />)}</Group>
      <Group title="Kms driven">{KMS.map((k) => <Opt key={k} type="radio" name="kmMax" value={k} checked={f.kmMax === k} label={`${k.toLocaleString("en-IN")} kms or less`} />)}</Group>
      <Group title="Fuel type">{FUELS.map((x) => <Opt key={x} type="checkbox" name="fuel" value={x} checked={f.fuel.includes(x)} label={capitalise(x)} />)}</Group>
      <Group title="Body type">{BODY_TYPES.map((x) => <Opt key={x} type="checkbox" name="body" value={x} checked={f.body.includes(x)} label={x === "suv" || x === "muv" ? x.toUpperCase() : capitalise(x)} />)}</Group>
      <Group title="Transmission">{TRANSMISSIONS.map((x) => <Opt key={x} type="checkbox" name="transmission" value={x} checked={f.transmission.includes(x)} label={capitalise(x)} />)}</Group>
      <Group title="Colour"><div className="flex flex-wrap gap-2">{COLOURS.map((c) => (
        <label key={c.name} title={capitalise(c.name)} className="cursor-pointer"><input type="checkbox" name="colour" value={c.name} defaultChecked={f.colours.includes(c.name)} className="peer sr-only" />
          <span className="block h-7 w-7 rounded-md border peer-checked:ring-2 peer-checked:ring-green-600" style={{ background: c.hex }} /><span className="sr-only">{c.name}</span></label>))}</div></Group>
      <Group title="Owner">{[1, 2, 3].map((n) => <Opt key={n} type="radio" name="ownerMax" value={n} checked={f.ownerMax === n} label={n === 1 ? "1st owner" : `Up to ${n} owners`} />)}</Group>
      <Group title="Seats">{[5, 7].map((n) => <Opt key={n} type="radio" name="seats" value={n} checked={f.seats === n} label={`${n} seater`} />)}</Group>
      <Group title="Seller type">{SELLER_TYPES.map((x) => <Opt key={x} type="radio" name="sellerType" value={x} checked={f.sellerType === x} label={capitalise(x)} />)}</Group>
      {hubs.length > 0 && <Group title="Carix24 hubs"><select name="hub" defaultValue={f.hub ?? ""} className="w-full rounded-lg border px-2 py-1.5"><option value="">All hubs</option>{hubs.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></Group>}
      <button className="mt-4 w-full rounded-lg bg-brand py-2 font-semibold text-white hover:bg-brand-dark">Apply filters</button>
    </form>
  );
}
