import Link from "next/link";
import { connectDB } from "@/lib/db";
import { Product, InventoryMovement } from "@/models/catalog";
import { StockAdjust } from "@/components/admin/StockAdjust";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ q?: string; low?: string }> }) {
  const sp = await searchParams;
  await connectDB();
  const filter: Record<string, unknown> = { status: { $ne: "archived" } };
  if (sp.q) { const rx = new RegExp(esc(sp.q.slice(0, 60)), "i"); filter.$or = [{ "name.es": rx }, { sku: rx }, { "variants.sku": rx }]; }
  if (sp.low === "1") filter.$expr = { $lte: ["$stock", "$lowStockThreshold"] };
  const [products, moves] = await Promise.all([
    Product.find(filter).sort({ stock: 1 }).limit(60).select("name sku stock lowStockThreshold variants.sku variants.stock variants.name").lean(),
    InventoryMovement.find().sort({ createdAt: -1 }).limit(25).populate("product", "name sku").lean(),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-extrabold">Inventario</h1>
      <form className="flex flex-wrap gap-2 rounded-2xl bg-white p-3 shadow-card">
        <input name="q" defaultValue={sp.q} placeholder="Nombre o SKU" className="h-10 flex-1 rounded-lg border border-line px-3 text-sm" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="low" value="1" defaultChecked={sp.low === "1"} className="size-4 accent-navy" />Solo stock bajo</label>
        <button className="h-10 rounded-lg bg-navy px-4 text-sm font-bold text-white">Buscar</button>
      </form>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-soft text-xs uppercase text-muted"><tr><th className="p-3">Producto / variante</th><th className="p-3">SKU</th><th className="p-3">Stock</th><th className="p-3">Ajustar</th></tr></thead>
          <tbody className="divide-y divide-line">
            {products.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-muted">Sin productos.</td></tr>}
            {products.flatMap((p) => {
              const rows = p.variants?.length
                ? p.variants.map((v: { sku: string; stock: number; name?: { es?: string } }) => ({ key: `${p._id}-${v.sku}`, name: `${p.name?.es} — ${v.name?.es || v.sku}`, sku: v.sku, stock: v.stock, variantSku: v.sku }))
                : [{ key: String(p._id), name: p.name?.es ?? "", sku: p.sku, stock: p.stock, variantSku: "" }];
              return rows.map((r: { key: string; name: string; sku: string; stock: number; variantSku: string }) => (
                <tr key={r.key}>
                  <td className="p-3"><Link href={`/admin/content/products/${p._id}`} className="hover:underline">{r.name}</Link></td>
                  <td className="p-3 text-muted">{r.sku}</td>
                  <td className={`p-3 font-bold ${r.stock <= (p.lowStockThreshold ?? 5) ? "text-promo" : ""}`}>{r.stock}</td>
                  <td className="p-3"><StockAdjust productId={String(p._id)} variantSku={r.variantSku} /></td>
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>
      <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
        <h2 className="mb-3 font-bold">Historial de movimientos</h2>
        <ul className="divide-y divide-line text-sm">
          {moves.length === 0 && <li className="py-2 text-muted">Sin movimientos.</li>}
          {moves.map((mv) => (
            <li key={String(mv._id)} className="flex flex-wrap justify-between gap-2 py-2">
              <span>{(mv.product as { name?: { es?: string } })?.name?.es} {mv.variantSku && `(${mv.variantSku})`}</span>
              <span className="text-muted">{mv.reason} {mv.note && `· ${mv.note}`}</span>
              <strong className={mv.delta < 0 ? "text-promo" : "text-wa"}>{mv.delta > 0 ? `+${mv.delta}` : mv.delta}</strong>
              <span className="text-xs text-muted">{new Date(mv.createdAt).toLocaleString("es-EC", { timeZone: "America/Guayaquil" })}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
