import { z } from "zod";
import { ok, parseJson, route } from "@/lib/api";
import { cartLineSchema } from "@/lib/validation";
import { Cart } from "@/models/users";

export const runtime = "nodejs";

type Item = { product: string; variantSku: string; qty: number; savedForLater: boolean };

/** Replace (or merge on sign-in) the signed-in user's cart. Only ids/qty are stored; never prices. */
export const PUT = route({ auth: "user" }, async (req, _c, user) => {
  const b = await parseJson(req, z.object({ items: z.array(cartLineSchema).max(100), merge: z.boolean().optional() }));
  let items: Item[] = b.items.map((l) => ({ product: l.productId, variantSku: l.variantSku, qty: l.qty, savedForLater: !!l.savedForLater }));
  if (b.merge) {
    const cur = await Cart.findOne({ user: user!.id }).lean();
    const map = new Map<string, Item>();
    for (const i of cur?.items ?? []) map.set(`${i.product}:${i.variantSku}`, { product: String(i.product), variantSku: i.variantSku ?? "", qty: i.qty, savedForLater: !!i.savedForLater });
    for (const i of items) {
      const k = `${i.product}:${i.variantSku}`;
      const prev = map.get(k);
      map.set(k, prev ? { ...prev, qty: Math.min(999, Math.max(prev.qty, i.qty)) } : i);
    }
    items = [...map.values()].slice(0, 100);
  }
  await Cart.updateOne({ user: user!.id }, { items }, { upsert: true });
  return ok({ items: items.map((i) => ({ productId: i.product, variantSku: i.variantSku, qty: i.qty, savedForLater: i.savedForLater })) });
});
