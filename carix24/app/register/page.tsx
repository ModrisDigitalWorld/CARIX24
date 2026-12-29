import type { Metadata } from "next";
import { RegisterForm } from "@/components/AuthForms";
export const metadata: Metadata = { title: "Create account", robots: { index: false } };
export default function Register() { return <RegisterForm google={!!process.env.GOOGLE_CLIENT_ID} />; }
