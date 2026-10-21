/**
 * Configuracion central de la biblioteca.
 *
 * TODO antes de publicar:
 *  - confirmar el numero de WhatsApp (hoy: +1 347 678 0942)
 *  - anadir el dominio real en site.url y en app/sitemap.ts
 *  - completar los datos de la autoria en /contacto y /privacidad
 */

export const site = {
  name: "Kala Bhairava",
  legalName: "Kala Bhairava",
  tagline: "Biblioteca de relojería",
  description:
    "Archivo de diseño de relojes: 1.877 referencias indexadas por casa y línea, con movimiento, caja, esfera y qué mirar en cada una. Un catálogo de estudio, sin precios y sin tienda.",
  /**
   * Dominio con el que se publica. Se fija por variable de entorno en el
   * momento del build, para que el mismo proyecto sirva para produccion y
   * para un entorno de pruebas sin tocar el codigo.
   */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://kalabhairava.co").replace(
    /\/$/,
    "",
  ),
  locale: "es_CO",
  city: "Bogotá",
  country: "Colombia",
  phoneDisplay: "+1 (347) 678-0942",
  phoneRaw: "13476780942",
  whatsappDefaultMessage:
    "Hola, estoy consultando la biblioteca de Kala Bhairava y me gustaría resolver una duda sobre una referencia.",
  email: "hola@kalabhairava.co",
  address: "Bogotá D.C., Colombia",
  social: {
    instagram: "https://instagram.com/kalabhairava",
  },
} as const;

export const company = {
  razonSocial: "Kala Bhairava",
  nit: "NIT por definir",
  domicilio: "Bogotá D.C., Colombia",
  telefono: "+1 (347) 678-0942",
  email: "hola@kalabhairava.co",
} as const;

/**
 * Alcance de la biblioteca.
 *
 * La biblioteca documenta y compara referencias de relojería. No es un
 * catalogo comercial: no hay precios, no hay carrito, no hay forma de pago
 * y no hay canal de compra. Las fotos provienen del catalogo de un
 * proveedor y se usan como material de estudio.
 */
export const scope = {
  title: "Qué es esta biblioteca",
  body: [
    "Kala Bhairava es un archivo de diseño de relojería. Indexa 1.907 referencias de 40 casas, ordenadas por casa y línea de modelo, con el movimiento, el material de caja, el diámetro y lo que conviene mirar en cada una.",
    "No es una tienda. No hay precios, no hay carrito, no hay pasarela de pago y no vendemos nada desde aquí. El propósito es estudiar: entender qué distingue a un Submariner de un Sea-Dweller, cómo se lee un bisel de 24 horas o qué le pasa a un GMT cuando el día se acorta.",
    "Las imágenes provienen del catálogo público de un proveedor y se reproducen aquí con fines de estudio y comparación. Los relojes que las casas venden originales no están a la venta en este sitio, ni por nosotros ni por el proveedor.",
  ],
} as const;
