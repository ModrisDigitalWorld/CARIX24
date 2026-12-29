import Link from "next/link";
const tabs = [["/dashboard", "Overview"], ["/dashboard/favorites", "Favorites"], ["/dashboard/bookings", "Test drives"], ["/dashboard/requests", "Purchase requests"]];
export default function DashLayout({ children }: { children: React.ReactNode }) {
  return (<div><nav aria-label="Dashboard" className="border-b bg-white"><ul className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4">{tabs.map(([h, l]) => <li key={h}><Link href={h} className="block whitespace-nowrap px-4 py-3 text-sm font-medium hover:text-brand-dark">{l}</Link></li>)}</ul></nav>{children}</div>);
}
