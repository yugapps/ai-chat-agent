import { site } from "./site";

/**
 * Enlaces de WhatsApp.
 *
 * La biblioteca no vende, asi que no hay un enlace de cotizacion por
 * referencia: hay un unico canal de consulta. El mensaje lleva el contexto
 * para que la persona no tenga que explicar de que esta hablando.
 */

export function waLink(message: string): string {
  return `https://wa.me/${site.phoneRaw}?text=${encodeURIComponent(message)}`;
}

export function waGeneralLink(topic?: string): string {
  return waLink(
    topic
      ? `Hola, escribo desde la biblioteca de Kala Bhairava. Quiero consultar sobre: ${topic}.`
      : site.whatsappDefaultMessage,
  );
}
