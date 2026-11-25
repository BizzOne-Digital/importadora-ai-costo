"use client";
import { createContext, useContext, useState } from "react";
import { toast } from "sonner";
import { LocalImageField } from "./LocalImageField";
import { getPath, setPath } from "./FieldInput";

type Rec = Record<string, unknown>;
const inp = "h-10 w-full rounded-lg border border-line px-3 text-sm outline-none focus:border-navy";

type C = { v: (p: string) => unknown; set: (p: string) => (x: unknown) => void };
const Ctx = createContext<C>(null as never);

function T({ p, label, type = "text" }: { p: string; label: string; type?: string }) {
  const { v, set } = useContext(Ctx);
  return <label className="block text-sm font-semibold">{label}<input type={type} className={`${inp} mt-1 font-normal`} value={String(v(p) ?? "")} onChange={(e) => set(p)(type === "number" ? Number(e.target.value) : e.target.value)} /></label>;
}
function L({ p, label }: { p: string; label: string }) {
  const { v, set } = useContext(Ctx);
  return (
    <div className="text-sm font-semibold">{label}
      <div className="mt-1 grid gap-2 md:grid-cols-2">
        <input className={`${inp} font-normal`} placeholder="ES" aria-label={`${label} ES`} value={String(v(`${p}.es`) ?? "")} onChange={(e) => set(`${p}.es`)(e.target.value)} />
        <input className={`${inp} font-normal`} placeholder="EN" aria-label={`${label} EN`} value={String(v(`${p}.en`) ?? "")} onChange={(e) => set(`${p}.en`)(e.target.value)} />
      </div>
    </div>
  );
}
function B({ p, label, disabled }: { p: string; label: string; disabled?: boolean }) {
  const { v, set } = useContext(Ctx);
  return <label className={`flex items-center gap-2 text-sm font-semibold ${disabled ? "opacity-50" : ""}`}><input type="checkbox" disabled={disabled} className="size-4 accent-navy" checked={!!v(p)} onChange={(e) => set(p)(e.target.checked)} />{label}</label>;
}
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-card"><h2 className="font-bold">{title}</h2>{children}</section>;
}


export function SettingsForm({ initial, cardProviderConfigured }: { initial: Rec; cardProviderConfigured: boolean }) {
  const [s, setS] = useState<Rec>(initial);
  const [busy, setBusy] = useState(false);
  const ctx = { v: (p: string) => getPath(s, p), set: (p: string) => (x: unknown) => setS((o) => setPath(o, p, x)) };

  return (
    <Ctx.Provider value={ctx}>
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const r = await fetch("/api/admin/ops", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "settings.save", ...s }) });
          const d = await r.json();
          if (!r.ok) throw new Error(d.error + (d.details ? ` ${JSON.stringify(d.details)}` : ""));
          toast.success("Ajustes guardados. La tienda se actualizó.");
        } catch (err) {
          toast.error((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-5"
    >
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-extrabold">Ajustes</h1><button disabled={busy} className="h-10 rounded-lg bg-navy px-6 text-sm font-bold text-white disabled:opacity-50">{busy ? "Guardando..." : "Guardar"}</button></div>
      <Card title="Marca">
        <div className="flex flex-wrap gap-6">
          <LocalImageField label="Logo (alta resolución, PNG transparente)" folder="misc" value={String(ctx.v("logo") ?? "")} onChange={ctx.set("logo")} />
          <LocalImageField label="Favicon" folder="misc" value={String(ctx.v("favicon") ?? "")} onChange={ctx.set("favicon")} />
        </div>
      </Card>
      <Card title="Contacto y horario">
        <div className="grid gap-4 md:grid-cols-2">
          <T p="contact.email" label="Correo" /><T p="contact.phone" label="Teléfono" />
          <T p="contact.whatsapp" label="WhatsApp (vacío = botón oculto hasta confirmar)" /><T p="contact.address" label="Dirección" />
          <T p="contact.mapUrl" label="URL de mapa (Google Maps embed, opcional)" />
        </div>
        <L p="contact.whatsappMessage" label="Mensaje predeterminado de WhatsApp" />
        <L p="hours" label="Horario" />
      </Card>
      <Card title="Redes sociales (vacío = oculto)">
        <div className="grid gap-4 md:grid-cols-3"><T p="social.tiktok" label="TikTok" /><T p="social.instagram" label="Instagram" /><T p="social.facebook" label="Facebook" /></div>
      </Card>
      <Card title="Envíos e impuestos">
        <div className="grid gap-4 md:grid-cols-3">
          <label className="block text-sm font-semibold">Envío gratis desde (USD, 0 = desactivado)
            <input type="number" step="0.01" min="0" className={`${inp} mt-1 font-normal`} value={Number(ctx.v("shipping.freeThresholdCents") ?? 0) / 100} onChange={(e) => ctx.set("shipping.freeThresholdCents")(Math.round(Number(e.target.value) * 100))} />
          </label>
          <T p="shipping.taxPercent" label="Impuesto adicional % (0 si los precios incluyen IVA)" type="number" />
          <B p="shipping.vipFreeShipping" label="Envío gratis para miembros VIP" />
        </div>
      </Card>
      <Card title="Métodos de pago">
        <B p="payments.cardEnabled" label={`Tarjeta de crédito/débito ${cardProviderConfigured ? "" : "(no disponible: proveedor y credenciales pendientes)"}`} disabled={!cardProviderConfigured} />
        <B p="payments.qrEnabled" label="Transferencia / código QR (requiere datos bancarios)" />
        <div className="grid gap-4 md:grid-cols-3">
          <T p="payments.qr.bankName" label="Banco" /><T p="payments.qr.accountHolder" label="Titular" /><T p="payments.qr.accountNumber" label="Número de cuenta" />
          <T p="payments.qr.accountType" label="Tipo de cuenta" /><T p="payments.qr.idNumber" label="RUC / Cédula" />
        </div>
        <LocalImageField label="Imagen del código QR del banco" folder="misc" value={String(ctx.v("payments.qr.qrImage") ?? "")} onChange={ctx.set("payments.qr.qrImage")} />
        <L p="payments.qr.instructions" label="Instrucciones de pago" />
      </Card>
      <Card title="Popup de bienvenida">
        <div className="grid gap-4 md:grid-cols-3"><B p="welcomePopup.enabled" label="Activo" /><T p="welcomePopup.firstPercent" label="% 1ra compra" type="number" /><T p="welcomePopup.secondPercent" label="% 2da compra" type="number" /></div>
      </Card>
      <Card title="SEO">
        <L p="seo.title" label="Título" /><L p="seo.description" label="Descripción" />
        <LocalImageField label="Imagen Open Graph (1200x630)" folder="misc" value={String(ctx.v("seo.ogImage") ?? "")} onChange={ctx.set("seo.ogImage")} />
      </Card>
    </form>
    </Ctx.Provider>
  );
}
