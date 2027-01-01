// "use client";
// import Link from "next/link";
// import { usePathname } from "next/navigation";
// import { useEffect, useRef, useState, type ReactNode } from "react";
// import { Bell, Car, ChevronDown, Heart, LayoutDashboard, LifeBuoy, LogOut, MapPin, Menu as MenuIcon, Phone, Search, User, X } from "lucide-react";
// import { logoutAction } from "@/app/actions/auth";
// import { CITIES, FUELS, KMS, PRICE_BUCKETS, SITE, YEARS, qs } from "@/config/site";

// export interface HeaderData { user: { name: string; home: string } | null; unread: number; shortlisted: number; carCount: number; brands: { slug: string; name: string; count: number }[] }
// const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
// const SELL_CITIES = CITIES.filter((c) => c.slug !== "uttar-pradesh");

// /** NOTE: the mobile drawer is rendered OUTSIDE <header>. The header uses backdrop-blur, and a filter on an ancestor makes "position: fixed" children size themselves to the header instead of the screen. */
// /** A dropdown button. Only one is open at a time; it closes on outside click, Escape, or navigation. */
// function Menu({ id, openId, setOpenId, label, icon, active, align = "left", chip, children }: { id: string; openId: string | null; setOpenId: (v: string | null) => void; label: ReactNode; icon?: ReactNode; active?: boolean; align?: "left" | "right"; chip?: boolean; children: ReactNode }) {
//   const open = openId === id;
//   const base = chip ? `rounded-full border bg-white px-3.5 py-1.5 text-sm shadow-sm hover:border-brand ${open ? "border-brand" : ""}` : `relative rounded-lg px-3 py-2 text-sm font-medium hover:bg-slate-100 ${active ? "text-brand-dark" : "text-slate-700"}`;
//   return (
//     <div className="relative" data-menu>
//       <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={`menu-${id}`} aria-current={active ? "page" : undefined} onClick={() => setOpenId(open ? null : id)} className={`flex items-center gap-1.5 ${base}`}>
//         {icon}{label}<ChevronDown size={14} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
//         {active && !chip && <span aria-hidden className="absolute inset-x-3 -bottom-px h-0.5 rounded bg-brand" />}
//       </button>
//       {open && <div id={`menu-${id}`} role="menu" className={`absolute top-full z-50 mt-2 max-h-[70vh] min-w-56 overflow-y-auto rounded-2xl border bg-white p-2 shadow-xl ${align === "right" ? "right-0" : "left-0"}`}>{children}</div>}
//     </div>
//   );
// }
// const Item = ({ href, children, strong }: { href: string; children: ReactNode; strong?: boolean }) => <Link role="menuitem" href={href} className={`block rounded-lg px-3 py-2 text-sm hover:bg-brand-light ${strong ? "font-semibold text-brand-dark" : ""}`}>{children}</Link>;
// const Heading = ({ children }: { children: ReactNode }) => <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">{children}</p>;
// const Badge = ({ n, label }: { n: number; label: string }) => n > 0 ? <span aria-label={label} className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">{n > 99 ? "99+" : n}</span> : null;

// export default function HeaderClient({ data }: { data: HeaderData }) {
//   const pathname = usePathname(), [openId, setOpenId] = useState<string | null>(null), [drawer, setDrawer] = useState(false), [scrolled, setScrolled] = useState(false);
//   const search = useRef<HTMLInputElement>(null), { user, unread, shortlisted, carCount, brands } = data;
//   const cityHere = CITIES.find((c) => pathname === `/used-cars/${c.slug}`)?.name;
//   const buyActive = /^\/(buy-cars|used-cars|used-car-brands|cars)(\/|$)/.test(pathname), sellActive = pathname.startsWith("/sell-car"), favActive = pathname.startsWith("/dashboard/favorites");
//   useEffect(() => { setOpenId(null); setDrawer(false); }, [pathname]);
//   useEffect(() => { const f = () => setScrolled(window.scrollY > 4); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
//   useEffect(() => {
//     const down = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest("[data-menu]")) setOpenId(null); };
//     const key = (e: KeyboardEvent) => {
//       if (e.key === "Escape") { if (openId) document.querySelector<HTMLElement>(`[aria-controls="menu-${openId}"]`)?.focus(); setOpenId(null); setDrawer(false); }
//       if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); search.current?.focus(); }
//     };
//     document.addEventListener("pointerdown", down); document.addEventListener("keydown", key); return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
//   }, [openId]);
//   useEffect(() => { document.body.style.overflow = drawer ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [drawer]);
//   const initials = user?.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase() ?? "";
//   const M = { openId, setOpenId };

//   return (
//     <>
//     <header className={`sticky top-0 z-40 bg-white/95 backdrop-blur transition-shadow ${scrolled ? "shadow-md" : "border-b"}`}>
//       <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
//         <Link href="/" aria-label="Carix24 home" className="flex shrink-0 items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white shadow-sm"><Car size={20} aria-hidden /></span><span className="text-[22px] font-bold tracking-tight text-slate-900">Carix<span className="text-brand">24</span></span></Link>
//         <div className="hidden md:block"><Menu id="loc" {...M} chip label={cityHere ?? "All locations"} icon={<MapPin size={15} aria-hidden className="text-brand" />}><Heading>Choose your city</Heading>{CITIES.map((c) => <Item key={c.slug} href={`/used-cars/${c.slug}`}>{c.name}</Item>)}<Item href="/buy-cars" strong>All locations</Item></Menu></div>
//         <form action="/buy-cars" role="search" className="relative hidden max-w-md flex-1 md:block">
//           <Search size={16} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
//           <input ref={search} name="q" type="search" aria-label="Search cars" placeholder="Search cars, models…" className="w-full rounded-full border border-transparent bg-slate-100 py-2.5 pl-10 pr-16 text-sm outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/20" />
//           <kbd aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">Ctrl K</kbd>
//         </form>
//         <nav aria-label="Main" className="ml-auto hidden items-center gap-0.5 lg:flex">
//           <Menu id="buy" {...M} label="Buy Cars" active={buyActive}><Item href="/buy-cars" strong>View all cars</Item><Heading>By city</Heading>{SELL_CITIES.map((c) => <Item key={c.slug} href={`/used-cars/${c.slug}`}>Used cars in {c.name}</Item>)}</Menu>
//           <Menu id="sell" {...M} label="Sell Cars" active={sellActive}><Item href="/sell-car" strong>Sell car online</Item><Heading>By city</Heading>{SELL_CITIES.map((c) => <Item key={c.slug} href={`/sell-car?city=${c.slug}`}>Sell cars in {c.name}</Item>)}<Heading>Help</Heading><Item href="/sell-car-guide">Sell car guide</Item></Menu>
//           <Link href="/dashboard/favorites" aria-label={shortlisted ? `Shortlisted, ${shortlisted} saved` : "Shortlisted"} aria-current={favActive ? "page" : undefined} className={`relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-slate-100 ${favActive ? "text-brand-dark" : "text-slate-700"}`}><span className="relative"><Heart size={17} aria-hidden /><Badge n={shortlisted} label="" /></span>Shortlisted</Link>
//           {user && <Link href="/notifications" aria-label={`Notifications, ${unread} unread`} className="relative ml-1 grid h-9 w-9 place-items-center rounded-full text-slate-600 hover:bg-slate-100"><Bell size={18} aria-hidden /><Badge n={unread} label="" /></Link>}
//           {user ? (
//             <Menu id="acct" {...M} align="right" label={<><span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-brand text-[11px] font-bold text-white">{initials}</span><span className="max-w-[90px] truncate">Account menu</span></>}>
//               <p className="px-3 py-2 text-sm font-semibold">Hi, {user.name.split(" ")[0]}</p>
//               <Item href={user.home}><LayoutDashboard size={14} className="mr-2 inline" aria-hidden />My dashboard</Item><Item href="/notifications"><Bell size={14} className="mr-2 inline" aria-hidden />Notifications{unread ? ` (${unread})` : ""}</Item><Item href="/support"><LifeBuoy size={14} className="mr-2 inline" aria-hidden />Support</Item>
//               <form action={logoutAction}><button role="menuitem" className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"><LogOut size={14} className="mr-2 inline" aria-hidden />Log out</button></form>
//             </Menu>
//           ) : <Menu id="acct" {...M} align="right" label="Account" icon={<User size={17} aria-hidden />}><Item href="/login" strong>Login</Item><Item href="/register">Sign up</Item></Menu>}
//           {SITE.phone && <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="ml-2 flex items-center gap-1.5 rounded-full bg-brand-light px-4 py-2 text-sm font-semibold text-brand-dark hover:bg-green-200"><Phone size={14} aria-hidden />Call Us: {SITE.phone}</a>}
//         </nav>
//         <div className="ml-auto flex items-center gap-1 lg:hidden">
//           {user && <Link href="/notifications" aria-label={`Notifications, ${unread} unread`} className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-slate-100"><Bell size={19} aria-hidden /><Badge n={unread} label="" /></Link>}
//           <button type="button" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-slate-100"><MenuIcon size={22} aria-hidden /></button>
//         </div>
//       </div>

//       <div className="hidden border-t bg-slate-50/80 lg:block"><div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2">
//         <span className="mr-1 text-xs font-bold uppercase tracking-wider text-slate-500">Explore by</span>
//         <Menu id="price" {...M} chip label="Price Range">{PRICE_BUCKETS.map((b) => <Item key={b.label} href={`/buy-cars${qs({ priceMin: b.min, priceMax: b.max })}`}>{b.label}</Item>)}</Menu>
//         <Menu id="make" {...M} chip label="Make & Model"><Heading>Popular brands</Heading>{brands.map((b) => <Item key={b.slug} href={`/used-cars/${b.slug}`}>{b.name} <span className="text-slate-400">({b.count})</span></Item>)}<Item href="/used-car-brands" strong>Browse all brands</Item></Menu>
//         <Menu id="year" {...M} chip label="Year">{YEARS.map((y) => <Item key={y} href={`/buy-cars${qs({ yearMin: y })}`}>{y} &amp; above</Item>)}</Menu>
//         <Menu id="fuel" {...M} chip label="Fuel">{FUELS.map((f) => <Item key={f} href={`/buy-cars${qs({ fuel: f })}`}>{cap(f)}</Item>)}</Menu>
//         <Menu id="km" {...M} chip label="Km Driven">{KMS.map((k) => <Item key={k} href={`/buy-cars${qs({ kmMax: k })}`}>{k.toLocaleString("en-IN")} km or less</Item>)}</Menu>
//         <span className="mx-1 h-5 w-px bg-slate-300" aria-hidden /><Link href="/used-car-brands" className="rounded-full px-3 py-1.5 text-sm hover:bg-white">Used Car Brands</Link><Link href="/about" className="rounded-full px-3 py-1.5 text-sm hover:bg-white">About Us</Link><Link href="/contact" className="rounded-full px-3 py-1.5 text-sm hover:bg-white">Contact Us</Link>
//         <span className="ml-auto text-sm text-slate-500" data-testid="car-count"><b className="text-slate-900">{carCount.toLocaleString("en-IN")}</b> {carCount === 1 ? "car" : "cars"} available</span>
//       </div></div>

//     </header>
//     {drawer && (
//         <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
//           <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="absolute inset-0 bg-black/40" />
//           <div className="absolute right-0 top-0 flex h-full w-[88%] max-w-sm flex-col overflow-y-auto bg-white p-4 shadow-2xl">
//             <div className="mb-4 flex items-center justify-between"><span className="text-xl font-bold">Carix<span className="text-brand">24</span></span><button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-slate-100"><X size={22} aria-hidden /></button></div>
//             <form action="/buy-cars" role="search" className="relative mb-4"><Search size={16} aria-hidden className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input name="q" type="search" aria-label="Search cars" placeholder="Search cars, models…" className="w-full rounded-full bg-slate-100 py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-brand/30" /></form>
//             <div className="mb-4 grid grid-cols-2 gap-2 text-sm font-semibold">
//               <Link href="/buy-cars" className="rounded-xl bg-brand px-3 py-3 text-center text-white">Buy a car</Link><Link href="/sell-car" className="rounded-xl border-2 border-brand px-3 py-3 text-center text-brand-dark">Sell your car</Link>
//               <Link href="/dashboard/favorites" className="rounded-xl border px-3 py-2.5 text-center">♡ Shortlisted{shortlisted ? ` (${shortlisted})` : ""}</Link><Link href={user ? "/support" : "/contact"} className="rounded-xl border px-3 py-2.5 text-center">Help</Link>
//             </div>
//             <nav aria-label="Mobile" className="space-y-1 text-sm">
//               <details className="rounded-xl border px-3 py-2"><summary className="cursor-pointer font-semibold">Cities</summary><ul className="mt-2 space-y-1">{CITIES.map((c) => <li key={c.slug}><Link href={`/used-cars/${c.slug}`} className="block rounded-lg px-2 py-1.5 hover:bg-brand-light">Used cars in {c.name}</Link></li>)}</ul></details>
//               <details className="rounded-xl border px-3 py-2"><summary className="cursor-pointer font-semibold">Price range</summary><ul className="mt-2 space-y-1">{PRICE_BUCKETS.map((b) => <li key={b.label}><Link href={`/buy-cars${qs({ priceMin: b.min, priceMax: b.max })}`} className="block rounded-lg px-2 py-1.5 hover:bg-brand-light">{b.label}</Link></li>)}</ul></details>
//               <details className="rounded-xl border px-3 py-2"><summary className="cursor-pointer font-semibold">Fuel type</summary><ul className="mt-2 space-y-1">{FUELS.map((f) => <li key={f}><Link href={`/buy-cars${qs({ fuel: f })}`} className="block rounded-lg px-2 py-1.5 hover:bg-brand-light">{cap(f)}</Link></li>)}</ul></details>
//               <Link href="/used-car-brands" className="block rounded-xl border px-3 py-2.5 font-semibold">Used car brands</Link><Link href="/about" className="block rounded-xl border px-3 py-2.5 font-semibold">About us</Link><Link href="/contact" className="block rounded-xl border px-3 py-2.5 font-semibold">Contact us</Link>
//             </nav>
//             <div className="mt-auto space-y-2 pt-5">
//               {user ? (<><Link href={user.home} className="block rounded-xl bg-slate-900 px-3 py-3 text-center text-sm font-semibold text-white">My dashboard</Link><form action={logoutAction}><button className="w-full rounded-xl border border-red-200 px-3 py-2.5 text-sm font-semibold text-red-700">Log out</button></form></>)
//                 : (<div className="grid grid-cols-2 gap-2 text-sm font-semibold"><Link href="/login" className="rounded-xl border px-3 py-3 text-center">Log in</Link><Link href="/register" className="rounded-xl bg-slate-900 px-3 py-3 text-center text-white">Sign up</Link></div>)}
//               {SITE.phone && <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="flex items-center justify-center gap-2 rounded-xl bg-brand-light px-3 py-3 text-sm font-semibold text-brand-dark"><Phone size={15} aria-hidden />Call Us: {SITE.phone}</a>}
//             </div>
//           </div>
//         </div>
//     )}
//     </>
//   );
// }

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bell,
  Car,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Menu as MenuIcon,
  Phone,
  Search,
  User,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import {
  CITIES,
  FUELS,
  KMS,
  PRICE_BUCKETS,
  SITE,
  YEARS,
  qs,
} from "@/config/site";
import Image from "next/image";

export interface HeaderData {
  user: { name: string; home: string } | null;
  unread: number;
  shortlisted: number;
  carCount: number;
  brands: { slug: string; name: string; count: number }[];
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const SELL_CITIES = CITIES.filter((c) => c.slug !== "uttar-pradesh");

/** Desktop dropdown menu */
function Menu({
  id,
  openId,
  setOpenId,
  label,
  icon,
  active,
  align = "left",
  chip,
  children,
}: {
  id: string;
  openId: string | null;
  setOpenId: (v: string | null) => void;
  label: ReactNode;
  icon?: ReactNode;
  active?: boolean;
  align?: "left" | "right";
  chip?: boolean;
  children: ReactNode;
}) {
  const open = openId === id;
  const base = chip
    ? `rounded-full border bg-white px-3.5 py-1.5 text-sm shadow-sm hover:border-brand ${open ? "border-brand" : ""}`
    : `relative rounded-lg px-3 py-2 text-sm font-medium hover:bg-slate-100 ${active ? "text-brand-dark" : "text-slate-700"}`;

  return (
    <div className="relative" data-menu>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`menu-${id}`}
        aria-current={active ? "page" : undefined}
        onClick={() => setOpenId(open ? null : id)}
        className={`flex items-center gap-1.5 ${base}`}
      >
        {icon}
        {label}
        <ChevronDown
          size={14}
          aria-hidden
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        />
        {active && !chip && (
          <span
            aria-hidden
            className="absolute inset-x-3 -bottom-px h-0.5 rounded bg-brand"
          />
        )}
      </button>
      {open && (
        <div
          id={`menu-${id}`}
          role="menu"
          className={`absolute top-full z-50 mt-2 max-h-[70vh] min-w-56 overflow-y-auto rounded-2xl border bg-white p-2 shadow-xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

const Item = ({
  href,
  children,
  strong,
}: {
  href: string;
  children: ReactNode;
  strong?: boolean;
}) => (
  <Link
    role="menuitem"
    href={href}
    className={`block rounded-lg px-3 py-2 text-sm hover:bg-brand-light ${strong ? "font-semibold text-brand-dark" : ""}`}
  >
    {children}
  </Link>
);

const Heading = ({ children }: { children: ReactNode }) => (
  <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
    {children}
  </p>
);

const Badge = ({ n, label }: { n: number; label: string }) =>
  n > 0 ? (
    <span
      aria-label={label}
      className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white"
    >
      {n > 99 ? "99+" : n}
    </span>
  ) : null;

export default function HeaderClient({ data }: { data: HeaderData }) {
  const pathname = usePathname();
  const [openId, setOpenId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [citySheet, setCitySheet] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const { user, unread, shortlisted, carCount, brands } = data;

  const cityHere = CITIES.find(
    (c) => pathname === `/used-cars/${c.slug}`,
  )?.name;
  const buyActive = /^\/(buy-cars|used-cars|used-car-brands|cars)(\/|$)/.test(
    pathname,
  );
  const sellActive = pathname.startsWith("/sell-car");
  const favActive = pathname.startsWith("/dashboard/favorites");

  useEffect(() => {
    setOpenId(null);
    setDrawer(false);
    setCitySheet(false);
  }, [pathname]);

  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 4);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);

  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest("[data-menu]")) setOpenId(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (openId)
          document
            .querySelector<HTMLElement>(`[aria-controls="menu-${openId}"]`)
            ?.focus();
        setOpenId(null);
        setDrawer(false);
        setCitySheet(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search.current?.focus();
      }
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [openId]);

  useEffect(() => {
    document.body.style.overflow = drawer || citySheet ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawer, citySheet]);

  const initials =
    user?.name
      .split(/\s+/)
      .map((p) => p[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() ?? "";
  const M = { openId, setOpenId };

  return (
    <>
      <header
        className={`sticky top-0 z-40 bg-white/95 backdrop-blur transition-shadow ${scrolled ? "shadow-md" : "border-b"}`}
      >
        {/* Primary Top Row */}
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3 sm:px-4 md:h-16 md:gap-3">
          {/* <Link href="/" aria-label="Carix24 home" className="flex shrink-0 items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand text-white shadow-sm md:h-9 md:w-9">
              <Car size={19} aria-hidden />
            </span>
            <span className="text-xl font-bold tracking-tight text-slate-900 md:text-[22px]">
              Carix<span className="text-brand">24</span>
            </span>
          </Link> */}

          <Link
            href="/"
            aria-label="Carix24 home"
            className="flex shrink-0 items-center"
          >
            <Image
              src="/logo.png"
              alt="Carix24"
              width={140}
              height={36}
              className="h-8 w-auto object-contain md:h-9"
            />
          </Link>

          {/* Mobile Compact City Trigger (< md) */}
          <button
            type="button"
            onClick={() => setCitySheet(true)}
            aria-label="Choose your city"
            className="flex min-w-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 active:bg-slate-100 md:hidden"
          >
            <MapPin size={13} aria-hidden className="shrink-0 text-brand" />
            <span className="max-w-[84px] truncate">
              {cityHere ?? "All cities"}
            </span>
            <ChevronDown
              size={12}
              aria-hidden
              className="shrink-0 text-slate-400"
            />
          </button>

          {/* Desktop City Dropdown (md+) */}
          <div className="hidden md:block">
            <Menu
              id="loc"
              {...M}
              chip
              label={cityHere ?? "All locations"}
              icon={<MapPin size={15} aria-hidden className="text-brand" />}
            >
              <Heading>Choose your city</Heading>
              {CITIES.map((c) => (
                <Item key={c.slug} href={`/used-cars/${c.slug}`}>
                  {c.name}
                </Item>
              ))}
              <Item href="/buy-cars" strong>
                All locations
              </Item>
            </Menu>
          </div>

          {/* Tablet/Desktop Search Bar (md+) */}
          <form
            action="/buy-cars"
            role="search"
            className="relative hidden max-w-md flex-1 md:block"
          >
            <Search
              size={16}
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              ref={search}
              name="q"
              type="search"
              aria-label="Search cars"
              placeholder="Search cars, models…"
              className="w-full rounded-full border border-transparent bg-slate-100 py-2.5 pl-10 pr-16 text-sm outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/20"
            />
            <kbd
              aria-hidden
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400"
            >
              Ctrl K
            </kbd>
          </form>

          {/* Desktop Nav (lg+) */}
          <nav
            aria-label="Main"
            className="ml-auto hidden items-center gap-0.5 lg:flex"
          >
            <Menu id="buy" {...M} label="Buy Cars" active={buyActive}>
              <Item href="/buy-cars" strong>
                View all cars
              </Item>
              <Heading>By city</Heading>
              {SELL_CITIES.map((c) => (
                <Item key={c.slug} href={`/used-cars/${c.slug}`}>
                  Used cars in {c.name}
                </Item>
              ))}
            </Menu>
            <Menu id="sell" {...M} label="Sell Cars" active={sellActive}>
              <Item href="/sell-car" strong>
                Sell car online
              </Item>
              <Heading>By city</Heading>
              {SELL_CITIES.map((c) => (
                <Item key={c.slug} href={`/sell-car?city=${c.slug}`}>
                  Sell cars in {c.name}
                </Item>
              ))}
              <Heading>Help</Heading>
              <Item href="/sell-car-guide">Sell car guide</Item>
            </Menu>
            <Link
              href="/dashboard/favorites"
              aria-label={
                shortlisted
                  ? `Shortlisted, ${shortlisted} saved`
                  : "Shortlisted"
              }
              aria-current={favActive ? "page" : undefined}
              className={`relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-slate-100 ${
                favActive ? "text-brand-dark" : "text-slate-700"
              }`}
            >
              <span className="relative">
                <Heart size={17} aria-hidden />
                <Badge n={shortlisted} label="" />
              </span>
              Shortlisted
            </Link>
            {user && (
              <Link
                href="/notifications"
                aria-label={`Notifications, ${unread} unread`}
                className="relative ml-1 grid h-9 w-9 place-items-center rounded-full text-slate-600 hover:bg-slate-100"
              >
                <Bell size={18} aria-hidden />
                <Badge n={unread} label="" />
              </Link>
            )}
            {user ? (
              <Menu
                id="acct"
                {...M}
                align="right"
                label={
                  <>
                    <span
                      aria-hidden
                      className="grid h-7 w-7 place-items-center rounded-full bg-brand text-[11px] font-bold text-white"
                    >
                      {initials}
                    </span>
                    <span className="max-w-[80px] truncate font-semibold text-base"> Hii, {user.name.split(" ")[0]}</span>
                  </>
                }
              >
                {/* <p className="px-3 py-2 text-sm font-semibold">
                  Hi, {user.name.split(" ")[0]}
                </p> */}
                <Item href={user.home}>
                  <LayoutDashboard
                    size={14}
                    className="mr-2 inline"
                    aria-hidden
                  />
                  My dashboard
                </Item>
                <Item href="/notifications">
                  <Bell size={14} className="mr-2 inline" aria-hidden />
                  Notifications{unread ? ` (${unread})` : ""}
                </Item>
                <Item href="/support">
                  <LifeBuoy size={14} className="mr-2 inline" aria-hidden />
                  Support
                </Item>
                <form action={logoutAction}>
                  <button
                    role="menuitem"
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"
                  >
                    <LogOut size={14} className="mr-2 inline" aria-hidden />
                    Log out
                  </button>
                </form>
              </Menu>
            ) : (
              <Menu
                id="acct"
                {...M}
                align="right"
                label="Account"
                icon={<User size={17} aria-hidden />}
              >
                <Item href="/login" strong>
                  Login
                </Item>
                <Item href="/register">Sign up</Item>
              </Menu>
            )}
            {SITE.phone && (
              <a
                href={`tel:${SITE.phone.replace(/\s/g, "")}`}
                className="ml-2 flex items-center gap-1.5 rounded-full bg-brand-light px-4 py-2 text-sm font-semibold text-brand-dark hover:bg-green-200"
              >
                <Phone size={14} aria-hidden />
                Call Us: {SITE.phone}
              </a>
            )}
          </nav>

          {/* Mobile / Tablet Quick Icons (< lg) */}
          <div className="ml-auto flex items-center gap-0.5 sm:gap-1 lg:hidden">
            {SITE.phone && (
              <a
                href={`tel:${SITE.phone.replace(/\s/g, "")}`}
                aria-label={`Call Us: ${SITE.phone}`}
                className="grid h-9 w-9 place-items-center rounded-full text-brand-dark active:bg-brand-light"
              >
                <Phone size={18} aria-hidden />
              </a>
            )}
            <Link
              href="/dashboard/favorites"
              aria-label={
                shortlisted
                  ? `Shortlisted, ${shortlisted} saved`
                  : "Shortlisted"
              }
              className={`relative grid h-9 w-9 place-items-center rounded-full active:bg-slate-100 ${
                favActive ? "text-brand-dark" : "text-slate-700"
              }`}
            >
              <Heart size={19} aria-hidden />
              <Badge n={shortlisted} label="" />
            </Link>
            {user && (
              <Link
                href="/notifications"
                aria-label={`Notifications, ${unread} unread`}
                className="relative grid h-9 w-9 place-items-center rounded-full text-slate-700 active:bg-slate-100"
              >
                <Bell size={19} aria-hidden />
                <Badge n={unread} label="" />
              </Link>
            )}
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={drawer}
              onClick={() => setDrawer(true)}
              className="grid h-9 w-9 place-items-center rounded-full text-slate-800 active:bg-slate-100"
            >
              <MenuIcon size={21} aria-hidden />
            </button>
          </div>
        </div>

        {/* Mobile Always-Accessible Search Row (< md) */}
        <div className="border-t border-slate-100 px-3 py-2 md:hidden">
          <form action="/buy-cars" role="search" className="relative">
            <Search
              size={15}
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              name="q"
              type="search"
              aria-label="Search cars"
              placeholder={`Search ${carCount > 0 ? `${carCount.toLocaleString("en-IN")} ` : ""}used cars, brands, models…`}
              className="w-full rounded-full bg-slate-100 py-2 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:bg-white focus:ring-2 focus:ring-brand/30"
            />
          </form>
        </div>

        {/* Desktop Secondary Filter Bar (lg+) */}
        <div className="hidden border-t bg-slate-50/80 lg:block">
          <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2">
            <span className="mr-1 text-xs font-bold uppercase tracking-wider text-slate-500">
              Explore by
            </span>
            <Menu id="price" {...M} chip label="Price Range">
              {PRICE_BUCKETS.map((b) => (
                <Item
                  key={b.label}
                  href={`/buy-cars${qs({ priceMin: b.min, priceMax: b.max })}`}
                >
                  {b.label}
                </Item>
              ))}
            </Menu>
            <Menu id="make" {...M} chip label="Make & Model">
              <Heading>Popular brands</Heading>
              {brands.map((b) => (
                <Item key={b.slug} href={`/used-cars/${b.slug}`}>
                  {b.name} <span className="text-slate-400">({b.count})</span>
                </Item>
              ))}
              <Item href="/used-car-brands" strong>
                Browse all brands
              </Item>
            </Menu>
            <Menu id="year" {...M} chip label="Year">
              {YEARS.map((y) => (
                <Item key={y} href={`/buy-cars${qs({ yearMin: y })}`}>
                  {y} &amp; above
                </Item>
              ))}
            </Menu>
            <Menu id="fuel" {...M} chip label="Fuel">
              {FUELS.map((f) => (
                <Item key={f} href={`/buy-cars${qs({ fuel: f })}`}>
                  {cap(f)}
                </Item>
              ))}
            </Menu>
            <Menu id="km" {...M} chip label="Km Driven">
              {KMS.map((k) => (
                <Item key={k} href={`/buy-cars${qs({ kmMax: k })}`}>
                  {k.toLocaleString("en-IN")} km or less
                </Item>
              ))}
            </Menu>
            <span className="mx-1 h-5 w-px bg-slate-300" aria-hidden />
            <Link
              href="/used-car-brands"
              className="rounded-full px-3 py-1.5 text-sm hover:bg-white"
            >
              Used Car Brands
            </Link>
            <Link
              href="/about"
              className="rounded-full px-3 py-1.5 text-sm hover:bg-white"
            >
              About Us
            </Link>
            <Link
              href="/contact"
              className="rounded-full px-3 py-1.5 text-sm hover:bg-white"
            >
              Contact Us
            </Link>
            <span
              className="ml-auto text-sm text-slate-500"
              data-testid="car-count"
            >
              <b className="text-slate-900">
                {carCount.toLocaleString("en-IN")}
              </b>{" "}
              {carCount === 1 ? "car" : "cars"} available
            </span>
          </div>
        </div>
      </header>

      {/* Mobile Bottom-Sheet City Picker (< md) */}
      {citySheet && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Choose your city"
        >
          <button
            type="button"
            aria-label="Close city picker"
            onClick={() => setCitySheet(false)}
            className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[75vh] overflow-y-auto rounded-t-3xl bg-white p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div
              className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200"
              aria-hidden
            />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Select your city
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setCitySheet(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-600"
              >
                <X size={18} aria-hidden />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Link
                href="/buy-cars"
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 font-semibold ${
                  !cityHere
                    ? "border-brand bg-brand-light text-brand-dark"
                    : "border-slate-200 text-slate-800"
                }`}
              >
                <span>All locations</span>
                <MapPin size={14} className="text-brand" aria-hidden />
              </Link>
              {CITIES.map((c) => {
                const active = cityHere === c.name;
                return (
                  <Link
                    key={c.slug}
                    href={`/used-cars/${c.slug}`}
                    className={`rounded-xl border px-3.5 py-2.5 font-medium ${
                      active
                        ? "border-brand bg-brand-light font-semibold text-brand-dark"
                        : "border-slate-200 text-slate-700"
                    }`}
                  >
                    {c.name}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile / Tablet Slide-Over Drawer (< lg) */}
      {drawer && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setDrawer(false)}
            className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
          />
          <div className="absolute right-0 top-0 flex h-full w-[88%] max-w-sm flex-col bg-white shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b px-4 py-3.5">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand text-white">
                  <Car size={18} aria-hidden />
                </span>
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  Carix<span className="text-brand">24</span>
                </span>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setDrawer(false)}
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-700 active:bg-slate-200"
              >
                <X size={20} aria-hidden />
              </button>
            </div>

            {/* Scrollable Drawer Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4">
              {/* Account Card (if logged in) */}
              {user && (
                <Link
                  href={user.home}
                  className="mb-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 active:bg-slate-100"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">
                    {initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">
                      Hi, {user.name}
                    </p>
                    <p className="text-xs font-medium text-brand-dark">
                      View my dashboard →
                    </p>
                  </div>
                </Link>
              )}

              {/* Primary Action Tiles */}
              <div className="mb-5 grid grid-cols-2 gap-2.5 text-sm">
                <Link
                  href="/buy-cars"
                  className="flex flex-col justify-between rounded-2xl bg-brand p-3.5 text-white shadow-sm active:opacity-95"
                >
                  <Car size={20} aria-hidden className="mb-2 opacity-90" />
                  <div>
                    <p className="font-bold leading-tight">Buy a car</p>
                    <p className="mt-0.5 text-[11px] text-white/85">
                      {carCount > 0
                        ? `${carCount.toLocaleString("en-IN")} available`
                        : "Explore all"}
                    </p>
                  </div>
                </Link>

                <Link
                  href="/sell-car"
                  className="flex flex-col justify-between rounded-2xl border-2 border-brand bg-brand-light/40 p-3.5 text-brand-dark active:bg-brand-light"
                >
                  <Car size={20} aria-hidden className="mb-2 text-brand" />
                  <div>
                    <p className="font-bold leading-tight">Sell your car</p>
                    <p className="mt-0.5 text-[11px] text-brand-dark/80">
                      Instant valuation
                    </p>
                  </div>
                </Link>

                <Link
                  href="/dashboard/favorites"
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5 font-semibold text-slate-800 active:bg-slate-50"
                >
                  <Heart
                    size={16}
                    aria-hidden
                    className="shrink-0 text-brand"
                  />
                  <span className="truncate">
                    Shortlisted{shortlisted ? ` (${shortlisted})` : ""}
                  </span>
                </Link>

                <Link
                  href={user ? "/support" : "/contact"}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5 font-semibold text-slate-800 active:bg-slate-50"
                >
                  <LifeBuoy
                    size={16}
                    aria-hidden
                    className="shrink-0 text-brand"
                  />
                  <span className="truncate">Help &amp; Support</span>
                </Link>
              </div>

              {/* Explore Filters */}
              <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Browse Used Cars
              </p>
              <nav aria-label="Mobile" className="space-y-2 text-sm">
                <details className="group rounded-xl border border-slate-200 bg-white">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-3 font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
                    <span>By City</span>
                    <ChevronDown
                      size={16}
                      className="text-slate-400 transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-3.5 py-3">
                    {CITIES.map((c) => (
                      <Link
                        key={c.slug}
                        href={`/used-cars/${c.slug}`}
                        className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 active:bg-brand-light active:text-brand-dark"
                      >
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </details>

                {brands.length > 0 && (
                  <details className="group rounded-xl border border-slate-200 bg-white">
                    <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-3 font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
                      <span>Popular Brands</span>
                      <ChevronDown
                        size={16}
                        className="text-slate-400 transition-transform group-open:rotate-180"
                      />
                    </summary>
                    <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-3.5 py-3">
                      {brands.map((b) => (
                        <Link
                          key={b.slug}
                          href={`/used-cars/${b.slug}`}
                          className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 active:bg-brand-light active:text-brand-dark"
                        >
                          {b.name}{" "}
                          <span className="text-slate-400">({b.count})</span>
                        </Link>
                      ))}
                      <Link
                        href="/used-car-brands"
                        className="rounded-full bg-brand-light px-3 py-1.5 text-xs font-semibold text-brand-dark"
                      >
                        All brands →
                      </Link>
                    </div>
                  </details>
                )}

                <details className="group rounded-xl border border-slate-200 bg-white">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-3 font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
                    <span>Price Range</span>
                    <ChevronDown
                      size={16}
                      className="text-slate-400 transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-3.5 py-3">
                    {PRICE_BUCKETS.map((b) => (
                      <Link
                        key={b.label}
                        href={`/buy-cars${qs({ priceMin: b.min, priceMax: b.max })}`}
                        className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 active:bg-brand-light active:text-brand-dark"
                      >
                        {b.label}
                      </Link>
                    ))}
                  </div>
                </details>

                <details className="group rounded-xl border border-slate-200 bg-white">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-3 font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
                    <span>Fuel Type</span>
                    <ChevronDown
                      size={16}
                      className="text-slate-400 transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-3.5 py-3">
                    {FUELS.map((f) => (
                      <Link
                        key={f}
                        href={`/buy-cars${qs({ fuel: f })}`}
                        className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 active:bg-brand-light active:text-brand-dark"
                      >
                        {cap(f)}
                      </Link>
                    ))}
                  </div>
                </details>

                <details className="group rounded-xl border border-slate-200 bg-white">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-3 font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
                    <span>Model Year &amp; Km Driven</span>
                    <ChevronDown
                      size={16}
                      className="text-slate-400 transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <div className="space-y-2.5 border-t border-slate-100 px-3.5 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {YEARS.map((y) => (
                        <Link
                          key={y}
                          href={`/buy-cars${qs({ yearMin: y })}`}
                          className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 active:bg-brand-light"
                        >
                          {y}+
                        </Link>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {KMS.map((k) => (
                        <Link
                          key={k}
                          href={`/buy-cars${qs({ kmMax: k })}`}
                          className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 active:bg-brand-light"
                        >
                          ≤ {k.toLocaleString("en-IN")} km
                        </Link>
                      ))}
                    </div>
                  </div>
                </details>

                <div className="pt-2">
                  <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    More
                  </p>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                    <Link
                      href="/used-car-brands"
                      className="block px-3.5 py-3 font-medium text-slate-800 active:bg-slate-50"
                    >
                      Used Car Brands
                    </Link>
                    <Link
                      href="/sell-car-guide"
                      className="block px-3.5 py-3 font-medium text-slate-800 active:bg-slate-50"
                    >
                      Sell Car Guide
                    </Link>
                    <Link
                      href="/about"
                      className="block px-3.5 py-3 font-medium text-slate-800 active:bg-slate-50"
                    >
                      About Us
                    </Link>
                    <Link
                      href="/contact"
                      className="block px-3.5 py-3 font-medium text-slate-800 active:bg-slate-50"
                    >
                      Contact Us
                    </Link>
                  </div>
                </div>
              </nav>
            </div>

            {/* Sticky Bottom Footer */}
            <div className="space-y-2 border-t bg-slate-50/80 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {user ? (
                <form action={logoutAction}>
                  <button className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm font-semibold text-red-700 active:bg-red-50">
                    <LogOut size={15} aria-hidden />
                    Log out
                  </button>
                </form>
              ) : (
                <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
                  <Link
                    href="/login"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-center text-slate-800"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-xl bg-slate-900 px-3 py-2.5 text-center text-white"
                  >
                    Sign up
                  </Link>
                </div>
              )}
              {SITE.phone && (
                <a
                  href={`tel:${SITE.phone.replace(/\s/g, "")}`}
                  className="flex items-center justify-center gap-2 rounded-xl bg-brand-light px-3 py-2.5 text-sm font-semibold text-brand-dark"
                >
                  <Phone size={15} aria-hidden />
                  Call Us: {SITE.phone}
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
