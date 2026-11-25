import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getMyOrder } from "@/services/account";
import { OrderStatusView } from "@/components/checkout/OrderStatusView";

export default async function MyOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, getSessionUser()]);
  const o = await getMyOrder(user!.id, id); // ownership enforced
  if (!o) notFound();
  return <OrderStatusView reference={o.reference} token={o.trackingToken} />;
}
