"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, Car, ChevronDown, Heart, LayoutDashboard, LifeBuoy, LogOut, MapPin, Menu as MenuIcon, Phone, Search, User, X } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { CITIES, FUELS, KMS, PRICE_BUCKETS, SITE, YEARS, qs } from "@/config/site";

export interface HeaderData { user: { name: string; home: string } | null; unread: number; shortlisted: number; carCount: number; brands: { slug: string; name: string; count: number }[] }
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const SELL_CITIES = CITIES.filter((c) => c.slug !== "uttar-pradesh");

/** NOTE: the mobile drawer is rendered OUTSIDE <header>. The header uses backdrop-blur, and a filter on an ancestor makes "position: fixed" children size themselves to the header instead of the screen. */
/** A dropdown button. Only one is open at a time; it closes on outside click, Escape, or navigation. */
function Menu({ id, openId, setOpenId, label, icon, active, align = "left", chip, children }: { id: string; openId: string | null; setOpenId: (v: string | null) => void; label: ReactNode; icon?: ReactNode; active?: boolean; align?: "left" | "right"; chip?: boolean; children: ReactNode }) {
  const open = openId === id;
  const base = chip ? `rounded-full border bg-white px-3.5 py-1.5 text-sm shadow-sm hover:border-brand ${open ? "border-brand" : ""}` : `relative rounded-lg px-3 py-2 text-sm font-medium hover:bg-slate-100 ${active ? "text-brand-dark" : "text-slate-700"}`;
  return (
    <div className="relative" data-menu>
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={`menu-${id}`} aria-current={active ? "page" : undefined} onClick={() => setOpenId(open ? null : id)} className={`flex items-center gap-1.5 ${base}`}>
        {icon}{label}<ChevronDown size={14} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
        {active && !chip && <span aria-hidden className="absolute inset-x-3 -bottom-px h-0.5 rounded bg-brand" />}
      </button>
      {open && <div id={`menu-${id}`} role="menu" className={`absolute top-full z-50 mt-2 max-h-[70vh] min-w-56 overflow-y-auto rounded-2xl border bg-white p-2 shadow-xl ${align === "right" ? "right-0" : "left-0"}`}>{children}</div>}
    </div>
  );
}
const Item = ({ href, children, strong }: { href: string; children: ReactNode; strong?: boolean }) => <Link role="menuitem" href={href} className={`block rounded-lg px-3 py-2 text-sm hover:bg-brand-light ${strong ? "font-semibold text-brand-dark" : ""}`}>{children}</Link>;
const Heading = ({ children }: { children: ReactNode }) => <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">{children}</p>;
const Badge = ({ n, label }: { n: number; label: string }) => n > 0 ? <span aria-label={label} className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">{n > 99 ? "99+" : n}</span> : null;

export default function HeaderClient({ data }: { data: HeaderData }) {
  const pathname = usePathname(), [openId, setOpenId] = useState<string | null>(null), [drawer, setDrawer] = useState(false), [scrolled, setScrolled] = useState(false);
  const search = useRef<HTMLInputElement>(null), { user, unread, shortlisted, carCount, brands } = data;
  const cityHere = CITIES.find((c) => pathname === `/used-cars/${c.slug}`)?.name;
  const buyActive = /^\/(buy-cars|used-cars|used-car-brands|cars)(\/|$)/.test(pathname), sellActive = pathname.startsWith("/sell-car"), favActive = pathname.startsWith("/dashboard/favorites");
  useEffect(() => { setOpenId(null); setDrawer(false); }, [pathname]);
  useEffect(() => { const f = () => setScrolled(window.scrollY > 4); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => {
    const down = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest("[data-menu]")) setOpenId(null); };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { if (openId) document.querySelector<HTMLElement>(`[aria-controls="menu-${openId}"]`)?.focus(); setOpenId(null); setDrawer(false); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); search.current?.focus(); }
    };
    document.addEventListener("pointerdown", down); document.addEventListener("keydown", key); return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [openId]);
  useEffect(() => { document.body.style.overflow = drawer ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [drawer]);
  const initials = user?.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase() ?? "";
  const M = { openId, setOpenId };

  return (
    <>
    <header className={`sticky top-0 z-40 bg-white/95 backdrop-blur transition-shadow ${scrolled ? "shadow-md" : "border-b"}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
        <Link href="/" aria-label="Carix24 home" className="flex shrink-0 items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white shadow-sm"><Car size={20} aria-hidden /></span><span className="text-[22px] font-bold tracking-tight text-slate-900">Carix<span className="text-brand">24</span></span></Link>
        <div className="hidden md:block"><Menu id="loc" {...M} chip label={cityHere ?? "All locations"} icon={<MapPin size={15} aria-hidden className="text-brand" />}><Heading>Choose your city</Heading>{CITIES.map((c) => <Item key={c.slug} href={`/used-cars/${c.slug}`}>{c.name}</Item>)}<Item href="/buy-cars" strong>All locations</Item></Menu></div>
        <form action="/buy-cars" role="search" className="relative hidden max-w-md flex-1 md:block">
          <Search size={16} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input ref={search} name="q" type="search" aria-label="Search cars" placeholder="Search cars, models…" className="w-full rounded-full border border-transparent bg-slate-100 py-2.5 pl-10 pr-16 text-sm outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/20" />
          <kbd aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">Ctrl K</kbd>
        </form>
        <nav aria-label="Main" className="ml-auto hidden items-center gap-0.5 lg:flex">
          <Menu id="buy" {...M} label="Buy Cars" active={buyActive}><Item href="/buy-cars" strong>View all cars</Item><Heading>By city</Heading>{SELL_CITIES.map((c) => <Item key={c.slug} href={`/used-cars/${c.slug}`}>Used cars in {c.name}</Item>)}</Menu>
          <Menu id="sell" {...M} label="Sell Cars" active={sellActive}><Item href="/sell-car" strong>Sell car online</Item><Heading>By city</Heading>{SELL_CITIES.map((c) => <Item key={c.slug} href={`/sell-car?city=${c.slug}`}>Sell cars in {c.name}</Item>)}<Heading>Help</Heading><Item href="/sell-car-guide">Sell car guide</Item></Menu>
          <Link href="/dashboard/favorites" aria-label={shortlisted ? `Shortlisted, ${shortlisted} saved` : "Shortlisted"} aria-current={favActive ? "page" : undefined} className={`relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-slate-100 ${favActive ? "text-brand-dark" : "text-slate-700"}`}><span className="relative"><Heart size={17} aria-hidden /><Badge n={shortlisted} label="" /></span>Shortlisted</Link>
          {user && <Link href="/notifications" aria-label={`Notifications, ${unread} unread`} className="relative ml-1 grid h-9 w-9 place-items-center rounded-full text-slate-600 hover:bg-slate-100"><Bell size={18} aria-hidden /><Badge n={unread} label="" /></Link>}
          {user ? (
            <Menu id="acct" {...M} align="right" label={<><span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-brand text-[11px] font-bold text-white">{initials}</span><span className="max-w-[90px] truncate">Account menu</span></>}>
              <p className="px-3 py-2 text-sm font-semibold">Hi, {user.name.split(" ")[0]}</p>
              <Item href={user.home}><LayoutDashboard size={14} className="mr-2 inline" aria-hidden />My dashboard</Item><Item href="/notifications"><Bell size={14} className="mr-2 inline" aria-hidden />Notifications{unread ? ` (${unread})` : ""}</Item><Item href="/support"><LifeBuoy size={14} className="mr-2 inline" aria-hidden />Support</Item>
              <form action={logoutAction}><button role="menuitem" className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"><LogOut size={14} className="mr-2 inline" aria-hidden />Log out</button></form>
            </Menu>
          ) : <Menu id="acct" {...M} align="right" label="Account" icon={<User size={17} aria-hidden />}><Item href="/login" strong>Login</Item><Item href="/register">Sign up</Item></Menu>}
          {SITE.phone && <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="ml-2 flex items-center gap-1.5 rounded-full bg-brand-light px-4 py-2 text-sm font-semibold text-brand-dark hover:bg-green-200"><Phone size={14} aria-hidden />Call Us: {SITE.phone}</a>}
        </nav>
        <div className="ml-auto flex items-center gap-1 lg:hidden">
          {user && <Link href="/notifications" aria-label={`Notifications, ${unread} unread`} className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-slate-100"><Bell size={19} aria-hidden /><Badge n={unread} label="" /></Link>}
          <button type="button" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-slate-100"><MenuIcon size={22} aria-hidden /></button>
        </div>
      </div>

      <div className="hidden border-t bg-slate-50/80 lg:block"><div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2">
        <span className="mr-1 text-xs font-bold uppercase tracking-wider text-slate-500">Explore by</span>
        <Menu id="price" {...M} chip label="Price Range">{PRICE_BUCKETS.map((b) => <Item key={b.label} href={`/buy-cars${qs({ priceMin: b.min, priceMax: b.max })}`}>{b.label}</Item>)}</Menu>
        <Menu id="make" {...M} chip label="Make & Model"><Heading>Popular brands</Heading>{brands.map((b) => <Item key={b.slug} href={`/used-cars/${b.slug}`}>{b.name} <span className="text-slate-400">({b.count})</span></Item>)}<Item href="/used-car-brands" strong>Browse all brands</Item></Menu>
        <Menu id="year" {...M} chip label="Year">{YEARS.map((y) => <Item key={y} href={`/buy-cars${qs({ yearMin: y })}`}>{y} &amp; above</Item>)}</Menu>
        <Menu id="fuel" {...M} chip label="Fuel">{FUELS.map((f) => <Item key={f} href={`/buy-cars${qs({ fuel: f })}`}>{cap(f)}</Item>)}</Menu>
        <Menu id="km" {...M} chip label="Km Driven">{KMS.map((k) => <Item key={k} href={`/buy-cars${qs({ kmMax: k })}`}>{k.toLocaleString("en-IN")} km or less</Item>)}</Menu>
        <span className="mx-1 h-5 w-px bg-slate-300" aria-hidden /><Link href="/used-car-brands" className="rounded-full px-3 py-1.5 text-sm hover:bg-white">Used Car Brands</Link><Link href="/about" className="rounded-full px-3 py-1.5 text-sm hover:bg-white">About Us</Link><Link href="/contact" className="rounded-full px-3 py-1.5 text-sm hover:bg-white">Contact Us</Link>
        <span className="ml-auto text-sm text-slate-500" data-testid="car-count"><b className="text-slate-900">{carCount.toLocaleString("en-IN")}</b> {carCount === 1 ? "car" : "cars"} available</span>
      </div></div>

    </header>
    {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="absolute inset-0 bg-black/40" />
          <div className="absolute right-0 top-0 flex h-full w-[88%] max-w-sm flex-col overflow-y-auto bg-white p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><span className="text-xl font-bold">Carix<span className="text-brand">24</span></span><button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-slate-100"><X size={22} aria-hidden /></button></div>
            <form action="/buy-cars" role="search" className="relative mb-4"><Search size={16} aria-hidden className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input name="q" type="search" aria-label="Search cars" placeholder="Search cars, models…" className="w-full rounded-full bg-slate-100 py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-brand/30" /></form>
            <div className="mb-4 grid grid-cols-2 gap-2 text-sm font-semibold">
              <Link href="/buy-cars" className="rounded-xl bg-brand px-3 py-3 text-center text-white">Buy a car</Link><Link href="/sell-car" className="rounded-xl border-2 border-brand px-3 py-3 text-center text-brand-dark">Sell your car</Link>
              <Link href="/dashboard/favorites" className="rounded-xl border px-3 py-2.5 text-center">♡ Shortlisted{shortlisted ? ` (${shortlisted})` : ""}</Link><Link href={user ? "/support" : "/contact"} className="rounded-xl border px-3 py-2.5 text-center">Help</Link>
            </div>
            <nav aria-label="Mobile" className="space-y-1 text-sm">
              <details className="rounded-xl border px-3 py-2"><summary className="cursor-pointer font-semibold">Cities</summary><ul className="mt-2 space-y-1">{CITIES.map((c) => <li key={c.slug}><Link href={`/used-cars/${c.slug}`} className="block rounded-lg px-2 py-1.5 hover:bg-brand-light">Used cars in {c.name}</Link></li>)}</ul></details>
              <details className="rounded-xl border px-3 py-2"><summary className="cursor-pointer font-semibold">Price range</summary><ul className="mt-2 space-y-1">{PRICE_BUCKETS.map((b) => <li key={b.label}><Link href={`/buy-cars${qs({ priceMin: b.min, priceMax: b.max })}`} className="block rounded-lg px-2 py-1.5 hover:bg-brand-light">{b.label}</Link></li>)}</ul></details>
              <details className="rounded-xl border px-3 py-2"><summary className="cursor-pointer font-semibold">Fuel type</summary><ul className="mt-2 space-y-1">{FUELS.map((f) => <li key={f}><Link href={`/buy-cars${qs({ fuel: f })}`} className="block rounded-lg px-2 py-1.5 hover:bg-brand-light">{cap(f)}</Link></li>)}</ul></details>
              <Link href="/used-car-brands" className="block rounded-xl border px-3 py-2.5 font-semibold">Used car brands</Link><Link href="/about" className="block rounded-xl border px-3 py-2.5 font-semibold">About us</Link><Link href="/contact" className="block rounded-xl border px-3 py-2.5 font-semibold">Contact us</Link>
            </nav>
            <div className="mt-auto space-y-2 pt-5">
              {user ? (<><Link href={user.home} className="block rounded-xl bg-slate-900 px-3 py-3 text-center text-sm font-semibold text-white">My dashboard</Link><form action={logoutAction}><button className="w-full rounded-xl border border-red-200 px-3 py-2.5 text-sm font-semibold text-red-700">Log out</button></form></>)
                : (<div className="grid grid-cols-2 gap-2 text-sm font-semibold"><Link href="/login" className="rounded-xl border px-3 py-3 text-center">Log in</Link><Link href="/register" className="rounded-xl bg-slate-900 px-3 py-3 text-center text-white">Sign up</Link></div>)}
              {SITE.phone && <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="flex items-center justify-center gap-2 rounded-xl bg-brand-light px-3 py-3 text-sm font-semibold text-brand-dark"><Phone size={15} aria-hidden />Call Us: {SITE.phone}</a>}
            </div>
          </div>
        </div>
    )}
    </>
  );
}