import "server-only";
import { connectDB } from "@/lib/db";
import { Order, Membership, CouponRedemption } from "@/models/commerce";
import { User } from "@/models/users";
import { Subscriber } from "@/models/content";
import { plain } from "./site";

/** All account reads are scoped to the session user's id (ownership enforced here). */
export async function getMyOrders(userId: string, limit = 50) {
  await connectDB();
  return plain(await Order.find({ user: userId }).sort({ createdAt: -1 }).limit(limit).select("reference totalCents paymentStatus fulfillmentStatus createdAt items.qty").lean());
}

export async function getMyOrder(userId: string, id: string) {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await connectDB();
  return plain(await Order.findOne({ _id: id, user: userId }).select("-idempotencyKey -history.by").lean());
}

export async function getMyProfile(userId: string) {
  await connectDB();
  return plain(await User.findById(userId).select("name email phone whatsapp addresses marketingConsent locale").lean());
}

export async function getMyMembership(userId: string) {
  await connectDB();
  return plain(await Membership.findOne({ user: userId }).sort({ createdAt: -1 }).populate("plan", "name priceCents").lean());
}

export async function getMyDiscounts(email: string) {
  await connectDB();
  const [sub, used] = await Promise.all([
    Subscriber.exists({ email, consent: true, active: true }),
    CouponRedemption.find({ email, status: { $ne: "released" } }).select("kind code amountCents status createdAt").lean(),
  ]);
  return plain({ subscribed: !!sub, used });
}
