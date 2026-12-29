// import type { Metadata } from "next";
// import { LoginForm } from "@/components/AuthForms";
// import { safeNext } from "@/lib/redirect";
// export const metadata: Metadata = { title: "Log in", robots: { index: false } };
// export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; reset?: string }> }) {
//   const sp = await searchParams;
//   return <LoginForm next={safeNext(sp.next, "")} google={!!process.env.GOOGLE_CLIENT_ID} notice={sp.reset ? "Your password was updated. Please log in." : sp.error === "google" ? "Google sign-in did not complete. Please try again or use your email and password." : sp.error === "suspended" ? "This account has been suspended. Contact support." : sp.error === "google_unavailable" ? "Google sign-in is not available right now." : sp.error === "unavailable" ? "Your session ended or the account is unavailable. Please log in again." : undefined} />;
// }



import type { Metadata } from "next";
import { LoginForm } from "@/components/AuthForms";
import { safeNext } from "@/lib/redirect";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false },
};

const NOTICE_MAP: Record<string, string> = {
  google: "Google sign-in did not complete. Please try again or use your email and password.",
  suspended: "This account has been suspended. Contact support.",
  google_unavailable: "Google sign-in is not available right now.",
  unavailable: "Your session ended or the account is unavailable. Please log in again.",
};

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; reset?: string }>;
}) {
  const sp = await searchParams;
  const notice = sp.reset
    ? "Your password was updated. Please log in."
    : sp.error
      ? NOTICE_MAP[sp.error]
      : undefined;

  return (
    <LoginForm
      next={safeNext(sp.next, "")}
      google={!!process.env.GOOGLE_CLIENT_ID}
      notice={notice}
    />
  );
}