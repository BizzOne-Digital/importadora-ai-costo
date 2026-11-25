import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { AuthCard } from "@/components/forms/AuthCard";
import { RegisterForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = { title: "Register", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [{ m }, sp] = await Promise.all([getT(), searchParams]);
  return <AuthCard title={m.auth.register}><RegisterForm next={sp.next ?? null} /></AuthCard>;
}
