import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { TrackForm } from "@/components/checkout/TrackForm";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.order.trackTitle, alternates: { canonical: "/track-order" } };
}

export default async function TrackOrderPage({ searchParams }: { searchParams: Promise<{ ref?: string; t?: string }> }) {
  const [{ m }, sp] = await Promise.all([getT(), searchParams]);
  return (
    <div className="mx-auto max-w-3xl px-3 py-10 sm:px-5">
      <h1 className="font-display text-3xl font-extrabold">{m.order.trackTitle}</h1>
      <p className="mt-2 text-muted">{m.order.trackHelp}</p>
      <TrackForm initialRef={sp.ref?.slice(0, 40) ?? ""} token={sp.t?.slice(0, 64)} />
    </div>
  );
}
