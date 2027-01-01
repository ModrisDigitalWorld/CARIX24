// import Link from "next/link";
// import {
//   CITIES,
//   FUELS,
//   KMS,
//   PRICE_BUCKETS,
//   SITE,
//   YEARS,
//   qs,
// } from "@/config/site";
// import { capitalise } from "@/lib/format";
// import { readSession } from "@/lib/session";
// import { homeFor } from "@/lib/redirect";
// import { logoutAction } from "@/app/actions/auth";
// import { unreadCount } from "@/modules/notifications/notifications.service";
// import Image from "next/image";
// import logo from "@/assets/logo.png";
// import LocationMenu from "./LocationMenu";


// const CITIESS = [
//   { name: "Chandigarh", slug: "chandigarh" },
//   { name: "Delhi NCR", slug: "delhi-ncr" },
//   { name: "Bengaluru", slug: "bengaluru" },
//   { name: "Mumbai", slug: "mumbai" },
// ];

// const Menu = ({
//   label,
//   children,
// }: {
//   label: string;
//   children: React.ReactNode;
// }) => (
//   <details className="group relative">
//     <summary className="flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium hover:bg-slate-100">
//       {label} <span aria-hidden>▾</span>
//     </summary>
//     <div className="absolute left-0 top-full z-50 mt-1 min-w-56 rounded-xl border bg-white p-2 shadow-lg">
//       {children}
//     </div>
//   </details>
// );
// const Item = ({
//   href,
//   children,
// }: {
//   href: string;
//   children: React.ReactNode;
// }) => (
//   <Link
//     href={href}
//     className="block rounded-lg px-3 py-2 text-sm hover:bg-brand-light"
//   >
//     {children}
//   </Link>
// );

// export default async function Header() {
//   const session = await readSession();
//   const unread = session ? await unreadCount(session.sub).catch(() => 0) : 0;
//   const account = session ? (
//     <>
//       <Item href={homeFor(session.role)}>My dashboard</Item>
//       <Item href="/notifications">
//         Notifications{unread > 0 ? ` (${unread})` : ""}
//       </Item>
//       <Item href="/support">Support</Item>
//       <form action={logoutAction}>
//         <button className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-brand-light">
//           Log out
//         </button>
//       </form>
//     </>
//   ) : (
//     <>
//       <Item href="/login">Login</Item>
//       <Item href="/register">Sign up</Item>
//     </>
//   );
//   return (
//     <header className="sticky top-0 z-40 border-b bg-white">
//       <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
//         <Link
//           href="/"
//           className="flex shrink-0 items-center"
//           aria-label="Carix24 home"
//         >
//           <Image
//             src={logo}
//             alt="Carix24"
//             width={140}
//             height={40}
//             priority
//             className="h-9 w-auto object-contain"
//           />
//         </Link>
//         {/* <Link href="/" className="text-2xl font-bold text-brand-dark" aria-label="Carix24 home">Carix24</Link> */}
//         <Menu label="📍 Location">
//           {CITIES.map((c) => (
//             <Item key={c.slug} href={`/used-cars/${c.slug}`}>
//               {c.name}
//             </Item>
//           ))}
//         </Menu>
//         <form
//           action="/buy-cars"
//           className="hidden flex-1 md:block"
//           role="search"
//         >
//           <input
//             name="q"
//             type="search"
//             placeholder="Search cars, models…"
//             aria-label="Search cars"
//             className="w-full max-w-md rounded-full border bg-slate-50 px-4 py-2 text-sm"
//           />
//         </form>
//         <nav
//           className="ml-auto hidden items-center gap-1 lg:flex"
//           aria-label="Main"
//         >
//           <Menu label="Buy Cars">
//             <Item href="/buy-cars">View all cars</Item>
//             {CITIES.filter((c) => c.slug !== "uttar-pradesh").map((c) => (
//               <Item key={c.slug} href={`/used-cars/${c.slug}`}>
//                 Used cars in {c.name}
//               </Item>
//             ))}
//           </Menu>
//           <Menu label="Sell Cars">
//             <Item href="/sell-car">Sell car online</Item>
//             {CITIES.filter((c) => c.slug !== "uttar-pradesh").map((c) => (
//               <Item key={c.slug} href={`/sell-car?city=${c.slug}`}>
//                 Sell cars in {c.name}
//               </Item>
//             ))}
//           </Menu>
//           <Link
//             href="/dashboard/favorites"
//             className="rounded-full px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
//           >
//             ♡ Shortlisted
//           </Link>
//           <Menu
//             label={
//               session
//                 ? `Hi, ${session.name.split(" ")[0]}${unread > 0 ? ` 🔔${unread}` : ""}`
//                 : "Account"
//             }
//           >
//             {account}
//           </Menu>
//           {SITE.phone && (
//             <a
//               href={`tel:${SITE.phone.replace(/\s/g, "")}`}
//               className="rounded-full bg-brand-light px-4 py-1.5 text-sm font-semibold text-brand-dark"
//             >
//               Call Us: {SITE.phone}
//             </a>
//           )}
//         </nav>
//         <details className="relative ml-auto lg:hidden">
//           <summary
//             className="rounded-lg border px-3 py-1.5 text-sm"
//             aria-label="Open menu"
//           >
//             ☰ Menu
//           </summary>
//           <div className="absolute right-0 top-full z-50 mt-1 w-64 space-y-1 rounded-xl border bg-white p-2 shadow-lg">
//             <form action="/buy-cars" role="search">
//               <input
//                 name="q"
//                 type="search"
//                 placeholder="Search cars…"
//                 className="mb-1 w-full rounded-lg border px-3 py-2 text-sm"
//               />
//             </form>
//             <Item href="/buy-cars">Buy cars</Item>
//             <Item href="/sell-car">Sell car</Item>
//             <Item href="/dashboard/favorites">Shortlisted</Item>
//             <Item href="/used-car-brands">Used car brands</Item>
//             <Item href="/about">About us</Item>
//             <Item href="/contact">Contact us</Item>
//             {session ? (
//               <Item href={homeFor(session.role)}>My dashboard</Item>
//             ) : (
//               <Item href="/login">Login / Sign up</Item>
//             )}
//           </div>
//         </details>
//       </div>
//       <div className="hidden border-t bg-slate-50 lg:block">
//         <div className="mx-auto flex max-w-7xl items-center gap-1 px-4 py-1.5">
//           <span className="mr-2 text-xs font-bold uppercase tracking-wide text-slate-500">
//             Explore by
//           </span>
//           <Menu label="Price Range">
//             {PRICE_BUCKETS.map((b) => (
//               <Item
//                 key={b.label}
//                 href={`/buy-cars${qs({ priceMin: b.min, priceMax: b.max })}`}
//               >
//                 {b.label}
//               </Item>
//             ))}
//           </Menu>
//           <Menu label="Make & Model">
//             <Item href="/used-car-brands">Browse all brands</Item>
//           </Menu>
//           <Menu label="Year">
//             {YEARS.map((y) => (
//               <Item key={y} href={`/buy-cars${qs({ yearMin: y })}`}>
//                 {y} & above
//               </Item>
//             ))}
//           </Menu>
//           <Menu label="Fuel">
//             {FUELS.map((f) => (
//               <Item key={f} href={`/buy-cars${qs({ fuel: f })}`}>
//                 {capitalise(f)}
//               </Item>
//             ))}
//           </Menu>
//           <Menu label="Km Driven">
//             {KMS.map((k) => (
//               <Item key={k} href={`/buy-cars${qs({ kmMax: k })}`}>
//                 {k.toLocaleString("en-IN")} km or less
//               </Item>
//             ))}
//           </Menu>
//           <Link
//             href="/used-car-brands"
//             className="rounded-full px-3 py-1.5 text-sm hover:bg-slate-100"
//           >
//             Used Car Brands
//           </Link>
//           <Link
//             href="/about"
//             className="rounded-full px-3 py-1.5 text-sm hover:bg-slate-100"
//           >
//             About Us
//           </Link>
//           <Link
//             href="/contact"
//             className="rounded-full px-3 py-1.5 text-sm hover:bg-slate-100"
//           >
//             Contact Us
//           </Link>
//         </div>
//       </div>
//     </header>
//   );
// }



import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { homeFor } from "@/lib/redirect";
import { readSession } from "@/lib/session";
import { favorites, vehicles } from "@/db/schema";
import { unreadCount } from "@/modules/notifications/notifications.service";
import { brandFacets } from "@/modules/vehicles/vehicles.search";
import HeaderClient from "./HeaderClient";

const safe = async <T,>(p: Promise<T>, fallback: T): Promise<T> => { try { return await p; } catch { return fallback; } };
/** Server part: gathers what the header shows (who is signed in, counts, top brands) and hands it to the interactive client part. */
export default async function Header() {
  const s = await readSession();
  const [unread, shortlisted, carCount, brands] = await Promise.all([
    s ? safe(unreadCount(s.sub), 0) : 0,
    s ? safe(db.$count(favorites, eq(favorites.userId, s.sub)), 0) : 0,
    safe(db.$count(vehicles, and(eq(vehicles.status, "published"), isNull(vehicles.deletedAt))), 0),
    safe(brandFacets().then((b) => b.slice(0, 8)), [])
  ]);
  return <HeaderClient data={{ user: s ? { name: s.name || "there", home: homeFor(s.role) } : null, unread, shortlisted, carCount, brands }} />;
}