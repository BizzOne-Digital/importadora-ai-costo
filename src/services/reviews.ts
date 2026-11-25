import "server-only";
import { revalidateTag } from "next/cache";
import { cachedQuery, dbRead } from "@/lib/cache";
import { Types } from "mongoose";
import { TAGS } from "@/config/site";
import { Product, Review } from "@/models/catalog";
import { Order } from "@/models/commerce";

export type PublicReview = { _id: string; user: string; authorName: string; rating: number; text: string; image?: string; verifiedPurchase: boolean; createdAt: string };

export const getProductReviews = cachedQuery(
  (productId: string): Promise<PublicReview[]> =>
    dbRead(() => Review.find({ product: productId, status: "approved" }).sort({ createdAt: -1 }).limit(50).select("user authorName rating text image verifiedPurchase createdAt").lean() as never, [] as PublicReview[]),
  ["product-reviews-v1"],
  { tags: [TAGS.reviews], revalidate: 3600 },
);

/** Verified only when the user has a paid order containing the product. */
export async function hasPurchased(userId: string, productId: string) {
  return !!(await Order.exists({ user: userId, paymentStatus: "paid", "items.product": productId }));
}

/** Recompute rating aggregates from approved reviews (called after moderation/edits). */
export async function recomputeRating(productId: string) {
  const [agg] = await Review.aggregate([
    { $match: { product: new Types.ObjectId(productId), status: "approved" } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne({ _id: productId }, { ratingAvg: agg?.avg ?? 0, ratingCount: agg?.count ?? 0 });
  revalidateTag(TAGS.reviews, { expire: 0 });
  revalidateTag(TAGS.products, { expire: 0 });
}
