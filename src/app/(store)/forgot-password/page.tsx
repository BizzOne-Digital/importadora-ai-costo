import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { AuthCard } from "@/components/forms/AuthCard";
import { ForgotForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = { title: "Password", robots: { index: false } };

export default async function ForgotPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const [{ m }, sp] = await Promise.all([getT(), searchParams]);
  return <AuthCard title={m.auth.reset}><ForgotForm token={sp.token ?? null} /></AuthCard>;
}
