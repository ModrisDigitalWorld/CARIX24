import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PhoneForm, VerifyForm } from "@/components/AuthForms";
import { requireUser } from "@/lib/session";
import { homeFor } from "@/lib/redirect";
export const metadata: Metadata = { title: "Verify mobile", robots: { index: false } };
export default async function VerifyPhone() {
  const { user, roles } = await requireUser();
  if (user.phoneVerifiedAt) redirect(homeFor(roles.find((r) => ["buyer", "seller", "dealer"].includes(r)) ?? "buyer"));
  if (!user.phone) return <PhoneForm />;
  return <VerifyForm phoneHint={`+91 ******${(user.phone ?? "").slice(-4)}`} />;
}
