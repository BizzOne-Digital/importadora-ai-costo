import { HttpError, ok, parseJson, rateLimit, route, objectId } from "@/lib/api";
import { reviewSchema } from "@/lib/validation";
import { Product, Review } from "@/models/catalog";
import { User } from "@/models/users";
import { hasPurchased, recomputeRating } from "@/services/reviews";
import { z } from "zod";

export const runtime = "nodejs";

/** Create or update the signed-in user's review. New/edited reviews go back to moderation. */
export const POST = route({ auth: "user" }, async (req, _c, user) => {
  await rateLimit("review", 10, 3600, user!.id);
  const b = await parseJson(req, reviewSchema);
  const product = await Product.exists({ _id: b.productId, status: "published" });
  if (!product) throw new HttpError(404, "Product not found");
  const u = await User.findById(user!.id).select("name").lean();
  const verified = await hasPurchased(user!.id, b.productId);
  // Review images must come from an authenticated upload; only accept our own upload URLs.
  const image = b.image && /^\/api\/uploads\/misc\/[A-Za-z0-9.-]+$/.test(b.image) ? b.image : "";
  await Review.findOneAndUpdate(
    { product: b.productId, user: user!.id },
    { rating: b.rating, text: b.text, image, authorName: (u?.name ?? "Cliente").split(" ")[0], verifiedPurchase: verified, status: "pending", reported: false },
    { upsert: true },
  );
  await recomputeRating(b.productId);
  return ok();
});

export const DELETE = route({ auth: "user" }, async (req, _c, user) => {
  const { productId } = await parseJson(req, z.object({ productId: objectId }));
  await Review.deleteOne({ product: productId, user: user!.id });
  await recomputeRating(productId);
  return ok();
});
