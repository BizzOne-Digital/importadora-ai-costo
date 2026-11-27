/**
 * Default CMS content (used until the admin edits a page). Legal texts are
 * templates that MUST be reviewed by the business owner before launch.
 */
type L = { es: string; en: string };
export const PAGE_DEFAULTS: Record<string, { title: L; body: L }> = {
  about: {
    title: { es: "Nosotros", en: "About Us" },
    body: {
      es: "Somos un espacio comercial especializado en productos de uñas y en una amplia variedad de artículos seleccionados al costo. Nuestra misión es acercar insumos esenciales para uñas y hallazgos de gran valor en múltiples categorías a precios directos y competitivos, ofreciendo calidad, variedad y excelentes oportunidades en cada visita.\n\n## Nuestra tienda\n\nNos encuentras en la Calle Bolívar 935 y Calle Eloy Alfaro, Centro Comercial Boulevard Ambato. Atendemos de lunes a sábado de 09:00 a 18:00 y realizamos envíos a todo el Ecuador.\n\n## A quién servimos\n\n- Técnicas y técnicos de uñas\n- Salones de belleza\n- Emprendedoras y emprendedores\n- Clientes mayoristas y minoristas\n- Público en general",
      en: "We are a retail space specializing in nail products and a wide variety of items selected at cost. Our mission is to bring essential nail supplies and great-value finds across many categories at direct, competitive prices, offering quality, variety and excellent opportunities on every visit.\n\n## Our store\n\nFind us at Calle Bolívar 935 y Calle Eloy Alfaro, Centro Comercial Boulevard Ambato. We are open Monday to Saturday, 09:00–18:00, and ship across Ecuador.\n\n## Who we serve\n\n- Nail technicians\n- Beauty salons\n- Entrepreneurs\n- Wholesale and retail customers\n- The general public",
    },
  },
  services: {
    title: { es: "Servicios", en: "Services" },
    body: {
      es: "## Productos, herramientas y accesorios para uñas\n\nEsmaltes, geles, sistema acrílico, preparadores, equipos eléctricos, herramientas, consumibles y decoración nail art.\n\n## Catálogo general\n\nCuidado del cabello, cuidado de la piel, maquillaje, artículos varios y combos.\n\n## Venta al por mayor y al por menor\n\nPrecios por volumen para salones, técnicas y emprendedoras. Solicita una cotización desde nuestra sección mayorista.\n\n## Coordinación de pedidos a nivel nacional\n\nCoordinamos tu pedido y lo enviamos a cualquier provincia del Ecuador.",
      en: "## Nail products, tools and accessories\n\nPolishes, gels, acrylic system, prep products, electrical equipment, tools, consumables and nail art decoration.\n\n## General catalog\n\nHair care, skincare, makeup, assorted goods and bundles.\n\n## Wholesale and retail\n\nVolume pricing for salons, technicians and entrepreneurs. Request a quote from our wholesale section.\n\n## Nationwide order coordination\n\nWe coordinate your order and ship it to any province in Ecuador.",
    },
  },
  pricing: {
    title: { es: "Precios", en: "Pricing" },
    body: {
      es: "Trabajamos con precios reales al costo. Los precios de cada producto se muestran en el catálogo y se confirman al finalizar la compra.\n\n## Precios al por mayor\n\nAlgunos productos tienen precios por volumen que se aplican automáticamente en el carrito al alcanzar la cantidad mínima. Para pedidos grandes, solicita una cotización personalizada.\n\n## Envíos\n\nEl costo de envío depende de la provincia y ciudad de destino y se calcula al momento del pago.",
      en: "We work with real at-cost prices. Each product's price is shown in the catalog and confirmed at the time of payment.\n\n## Wholesale prices\n\nSome products have volume pricing that applies automatically in the cart once the minimum quantity is reached. For large orders, request a custom quote.\n\n## Shipping\n\nShipping cost depends on the destination province and city and is calculated at the time of payment.",
    },
  },
  "privacy-policy": {
    title: { es: "Política de Privacidad", en: "Privacy Policy" },
    body: {
      es: "**Plantilla pendiente de revisión por el propietario.**\n\n## Datos que recopilamos\n\nNombre, correo, teléfono, WhatsApp y dirección de envío necesarios para procesar pedidos, reservas y consultas.\n\n## Uso de los datos\n\n- Procesar y entregar pedidos\n- Atender consultas y reservas\n- Enviar promociones solo con tu consentimiento explícito\n\n## Pagos\n\nNo almacenamos datos de tarjetas. Los comprobantes de transferencia se guardan de forma privada y solo los ve personal autorizado.\n\n## Tus derechos\n\nPuedes solicitar acceso, corrección o eliminación de tus datos escribiéndonos a nuestro correo de contacto, conforme a la Ley Orgánica de Protección de Datos Personales del Ecuador.",
      en: "**Template pending owner review.**\n\n## Data we collect\n\nName, email, phone, WhatsApp and shipping address needed to process orders, bookings and inquiries.\n\n## How we use it\n\n- Process and deliver orders\n- Answer inquiries and bookings\n- Send promotions only with your explicit consent\n\n## Payments\n\nWe do not store card data. Transfer receipts are stored privately and only seen by authorized staff.\n\n## Your rights\n\nYou may request access, correction or deletion of your data by emailing us, in accordance with Ecuador's Personal Data Protection Law.",
    },
  },
  "terms-and-conditions": {
    title: { es: "Términos y Condiciones", en: "Terms and Conditions" },
    body: {
      es: "**Plantilla pendiente de revisión por el propietario.**\n\n## Pedidos\n\nUn pedido se confirma cuando el pago es verificado. Los precios y el stock se validan al momento de la compra.\n\n## Pagos\n\nAceptamos los métodos de pago habilitados al momento del pago. Las transferencias se verifican manualmente antes de despachar.\n\n## Envíos y devoluciones\n\nConsulta nuestra Política de Envíos y Política de Cambios y Devoluciones.\n\n## Descuentos\n\nLos descuentos de bienvenida aplican una sola vez por correo en la primera y segunda compra pagada y no son acumulables salvo indicación.",
      en: "**Template pending owner review.**\n\n## Orders\n\nAn order is confirmed once payment is verified. Prices and stock are validated at purchase time.\n\n## Payments\n\nWe accept the payment methods enabled at the time of payment. Transfers are verified manually before dispatch.\n\n## Shipping and returns\n\nSee our Shipping Policy and Returns Policy.\n\n## Discounts\n\nWelcome discounts apply once per email on the first and second paid purchase and are not stackable unless stated.",
    },
  },
  "shipping-policy": {
    title: { es: "Política de Envíos", en: "Shipping Policy" },
    body: {
      es: "**Tarifas y tiempos pendientes de confirmación por el propietario.**\n\nRealizamos envíos a todo el Ecuador. El costo y el tiempo estimado dependen de la provincia y ciudad de destino y se muestran al momento del pago.\n\n## Despacho\n\nLos pedidos se despachan después de confirmar el pago.\n\n## Envío gratis\n\nCuando esté activo, el envío gratis aplica a pedidos que superen el monto mínimo indicado en el carrito, y a miembros VIP en pedidos elegibles.",
      en: "**Rates and times pending owner confirmation.**\n\nWe ship across Ecuador. Cost and estimated time depend on the destination province and city and are shown at the time of payment.\n\n## Dispatch\n\nOrders are dispatched after payment is confirmed.\n\n## Free shipping\n\nWhen active, free shipping applies to orders above the minimum shown in the cart, and to VIP members on eligible orders.",
    },
  },
  "returns-policy": {
    title: { es: "Cambios y Devoluciones", en: "Returns & Exchanges" },
    body: {
      es: "**Plantilla pendiente de revisión por el propietario.**\n\nSi recibes un producto defectuoso o incorrecto, contáctanos dentro de los primeros días tras la entrega con tu número de pedido y fotos del producto.\n\n- Los productos deben estar sin uso y en su empaque original\n- Por higiene, ciertos productos abiertos no admiten devolución\n- Coordinaremos el cambio o reembolso según corresponda",
      en: "**Template pending owner review.**\n\nIf you receive a defective or incorrect product, contact us within the first days after delivery with your order number and photos.\n\n- Products must be unused and in original packaging\n- For hygiene reasons, some opened products cannot be returned\n- We will arrange an exchange or refund as appropriate",
    },
  },
  "membership-policy": {
    title: { es: "Política de Membresía VIP", en: "VIP Membership Policy" },
    body: {
      es: `## Precio

$25 USD mensuales.

## Envíos gratis ilimitados

- Envío gratis a todo el Ecuador en cada compra mayor a $200.
- Cada pedido no debe exceder 10 libras (4,5 kg).
- Los pedidos de $200 o menos, o que superen las 10 libras, pagan el envío normal.

## Otros beneficios

Acceso prioritario a ofertas y promociones exclusivas.

## Renovación

Mientras no exista un proveedor de pagos recurrentes, la renovación es manual y mensual. Te avisaremos antes del vencimiento.

## Cancelación

Puedes cancelar en cualquier momento desde tu cuenta. Los beneficios se mantienen hasta la fecha de vencimiento del periodo pagado.`,
      en: `## Price

$25 USD per month.

## Unlimited free shipping

- Free shipping across Ecuador on each purchase over $200.
- Each order must not exceed 10 pounds (4.5 kg).
- Orders of $200 or less, or over 10 pounds, pay regular shipping.

## Other benefits

Priority access to offers and exclusive promotions.

## Renewal

Until a recurring payment provider is configured, renewal is manual and monthly. We will remind you before expiry.

## Cancellation

You can cancel anytime from your account. Benefits remain until the end of the paid period.`,
    },
  },
};
