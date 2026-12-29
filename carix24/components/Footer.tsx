// import Link from "next/link";
// import { CITIES } from "@/config/site";
// const L = ({ href, children }: { href: string; children: React.ReactNode }) => <li><Link href={href} className="hover:underline">{children}</Link></li>;
// export default function Footer() {
//   return (
//     <footer className="mt-16 bg-slate-900 text-slate-300">
//       <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
//         <div><div className="text-xl font-bold text-white">Carix24</div><p className="mt-2 text-sm">A managed marketplace for pre-owned cars in India. Every deal is coordinated by our team; buyer and seller contact details are never shared.</p></div>
//         <div><h3 className="mb-2 font-semibold text-white">Buy</h3><ul className="space-y-1 text-sm"><L href="/buy-cars">All used cars</L><L href="/used-car-brands">Used car brands</L>{CITIES.map((c) => <L key={c.slug} href={`/used-cars/${c.slug}`}>Used cars in {c.name}</L>)}</ul></div>
//         <div><h3 className="mb-2 font-semibold text-white">Sell</h3><ul className="space-y-1 text-sm"><L href="/sell-car">Sell your car</L><L href="/sell-car-guide">Sell car guide</L><L href="/how-it-works">How it works</L><L href="/faq">FAQ</L></ul></div>
//         <div><h3 className="mb-2 font-semibold text-white">Company</h3><ul className="space-y-1 text-sm"><L href="/about">About us</L><L href="/contact">Contact us</L><L href="/support">Support</L><L href="/privacy-policy">Privacy policy</L><L href="/terms-and-conditions">Terms and conditions</L><L href="/refund-policy">Refund policy</L></ul></div>
//       </div>
//       <div className="border-t border-slate-800 py-4 text-center text-xs">© {new Date().getFullYear()} Carix24. All rights reserved.</div>
//     </footer>
//   );
// }




import Link from "next/link";
import { CITIES } from "@/config/site";

function FooterLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="text-sm text-slate-400 transition-colors hover:text-white"
      >
        {children}
      </Link>
    </li>
  );
}

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div className="max-w-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-white"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-brand" />
              Carix24
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              A managed marketplace for pre-owned cars in India. Every deal is
              coordinated by our team; buyer and seller contact details are
              never shared.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Verified &amp; privacy-first deals
            </div>
          </div>

          {/* Buy */}
          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-white">
              Buy
            </h3>
            <ul className="space-y-2.5">
              <FooterLink href="/buy-cars">All used cars</FooterLink>
              <FooterLink href="/used-car-brands">Used car brands</FooterLink>
              {CITIES.map((c) => (
                <FooterLink key={c.slug} href={`/used-cars/${c.slug}`}>
                  Used cars in {c.name}
                </FooterLink>
              ))}
            </ul>
          </div>

          {/* Sell */}
          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-white">
              Sell
            </h3>
            <ul className="space-y-2.5">
              <FooterLink href="/sell-car">Sell your car</FooterLink>
              <FooterLink href="/sell-car-guide">Sell car guide</FooterLink>
              <FooterLink href="/how-it-works">How it works</FooterLink>
              <FooterLink href="/faq">FAQ</FooterLink>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-white">
              Company
            </h3>
            <ul className="space-y-2.5">
              <FooterLink href="/about">About us</FooterLink>
              <FooterLink href="/contact">Contact us</FooterLink>
              <FooterLink href="/support">Support</FooterLink>
              <FooterLink href="/privacy-policy">Privacy policy</FooterLink>
              <FooterLink href="/terms-and-conditions">
                Terms and conditions
              </FooterLink>
              <FooterLink href="/refund-policy">Refund policy</FooterLink>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-slate-800/80 bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Carix24. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/privacy-policy"
              className="transition-colors hover:text-slate-300"
            >
              Privacy
            </Link>
            <Link
              href="/terms-and-conditions"
              className="transition-colors hover:text-slate-300"
            >
              Terms
            </Link>
            <Link
              href="/refund-policy"
              className="transition-colors hover:text-slate-300"
            >
              Refunds
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}