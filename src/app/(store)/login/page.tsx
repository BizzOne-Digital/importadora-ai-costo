import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { AuthCard } from "@/components/forms/AuthCard";
import { LoginForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = { title: "Login", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [{ m }, sp] = await Promise.all([getT(), searchParams]);
  return <AuthCard title={m.auth.login}><LoginForm next={sp.next ?? null} /></AuthCard>;
}
