import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SITE } from "@/config/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Carix24 – Buy & Sell Certified Used Cars in India",
    template: "%s | Carix24",
  },
  description:
    "Carix24 is a managed marketplace for pre-owned cars. Browse verified used cars, book test drives and sell your car with our team handling the deal.",
  openGraph: { siteName: "Carix24", type: "website" },
  twitter: { card: "summary_large_image" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN">
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
