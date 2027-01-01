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


import Image from "next/image";
import Link from "next/link";
import { CITIES } from "@/config/site";
import logo from "@/assets/logo.png"; // Adjust path & extension to match your file

const FooterLink = ({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) => (
  <li>
    <Link
      href={href}
      className="text-sm text-slate-400 transition-colors hover:text-white"
    >
      {children}
    </Link>
  </li>
);

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Logo & Description */}
          <div className="lg:col-span-4 lg:pr-8">
            <Link
              href="/"
              aria-label="Carix24 home"
              className="inline-flex items-center"
            >
              <Image
                src={logo}
                alt="Carix24"
                className="h-9 w-auto object-contain"
              />
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              A managed marketplace for pre-owned cars in India. Every deal is
              coordinated by our team; buyer and seller contact details are
              never shared.
            </p>
          </div>

          {/* Buy */}
          <div className="lg:col-span-3">
            <h3 className="mb-3.5 text-sm font-semibold text-white">Buy</h3>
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
          <div className="lg:col-span-2">
            <h3 className="mb-3.5 text-sm font-semibold text-white">Sell</h3>
            <ul className="space-y-2.5">
              <FooterLink href="/sell-car">Sell your car</FooterLink>
              <FooterLink href="/sell-car-guide">Sell car guide</FooterLink>
              <FooterLink href="/how-it-works">How it works</FooterLink>
              <FooterLink href="/faq">FAQ</FooterLink>
            </ul>
          </div>

          {/* Company */}
          <div className="lg:col-span-3">
            <h3 className="mb-3.5 text-sm font-semibold text-white">Company</h3>
            <ul className="space-y-2.5">
              <FooterLink href="/about">About us</FooterLink>
              <FooterLink href="/contact">Contact us</FooterLink>
              <FooterLink href="/support">Support</FooterLink>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Carix24. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link
              href="/privacy-policy"
              className="transition-colors hover:text-slate-300"
            >
              Privacy policy
            </Link>
            <Link
              href="/terms-and-conditions"
              className="transition-colors hover:text-slate-300"
            >
              Terms and conditions
            </Link>
            <Link
              href="/refund-policy"
              className="transition-colors hover:text-slate-300"
            >
              Refund policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}