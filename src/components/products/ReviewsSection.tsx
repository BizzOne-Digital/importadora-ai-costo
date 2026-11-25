"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Star, BadgeCheck } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/components/providers/I18nProvider";
import { Stars } from "@/components/shared/Stars";
import { Button, TextArea, postJson } from "@/components/forms/fields";
import type { PublicReview } from "@/services/reviews";

export function ReviewsSection({ productId, reviews, signedIn }: { productId: string; reviews: PublicReview[]; signedIn: boolean }) {
  const { m, locale } = useT();
  const path = usePathname();
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rating) return toast.error(m.catalog.rating);
    const form = e.currentTarget;
    setBusy(true);
    try {
      await postJson("/api/reviews", { productId, rating, text: new FormData(form).get("text") });
      toast.success(m.product.reviewPending);
      form.reset();
      setRating(0);
      setOpen(false);
    } catch {
      toast.error(m.form.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="reviews" className="mt-12 scroll-mt-36">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-extrabold">{m.home.reviewsTitle}</h2>
        {signedIn ? (
          <Button variant="outline" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{m.product.writeReview}</Button>
        ) : (
          <Link href={`/login?next=${encodeURIComponent(path)}`} className="text-sm font-bold text-navy hover:underline">{m.product.loginToReview}</Link>
        )}
      </div>
      {open && (
        <form onSubmit={submit} className="mb-6 space-y-3 rounded-2xl border border-line bg-soft p-5">
          <fieldset>
            <legend className="mb-1 text-sm font-bold">{m.catalog.rating}</legend>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <button key={i} type="button" onClick={() => setRating(i)} aria-label={`${i}/5`} aria-pressed={rating === i}>
                  <Star className={`size-7 ${i <= rating ? "fill-gold text-gold" : "text-line"}`} />
                </button>
              ))}
            </div>
          </fieldset>
          <TextArea name="text" label={m.form.message} required minLength={3} maxLength={2000} />
          <Button loading={busy}>{m.form.send}</Button>
        </form>
      )}
      {reviews.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-soft p-6 text-center text-muted">{m.product.noReviews}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {reviews.map((r) => (
            <li key={r._id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex items-center justify-between">
                <Stars value={r.rating} />
                <time className="text-xs text-muted" dateTime={r.createdAt}>{new Date(r.createdAt).toLocaleDateString(locale === "es" ? "es-EC" : "en-US")}</time>
              </div>
              <p className="mt-2 text-[15px] text-ink/85">{r.text}</p>
              <p className="mt-3 text-sm font-bold">{r.authorName}</p>
              {r.verifiedPurchase && <p className="flex items-center gap-1 text-xs font-semibold text-wa"><BadgeCheck className="size-4" aria-hidden />{m.product.verified}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
