import type { MetadataRoute } from "next";
import { getReferences, getHouses, getLines } from "@/lib/catalog";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes = [
    "",
    "/catalogo/",
    "/casas/",
    "/disenos/",
    "/lineas/",
    "/guia/",
    "/glosario/",
    "/nosotros/",
    "/contacto/",
    "/gracias/",
    "/privacidad/",
    "/terminos/",
  ].map((r) => ({
    url: `${site.url}${r}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: r === "" ? 1 : 0.8,
  }));

  const houseRoutes = getHouses()
    .filter((h) => h.slug !== "all-products" && h.slug !== "general")
    .map((h) => ({
      url: `${site.url}/casa/${h.slug}/`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));

  const lineRoutes = getLines()
    .filter((l) => l.slug !== "general")
    .map((l) => ({
      url: `${site.url}/linea/${l.slug}/`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));

  const referenceRoutes = getReferences().map((r) => ({
    url: `${site.url}/referencia/${r.slug}/`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));

  return [...staticRoutes, ...houseRoutes, ...lineRoutes, ...referenceRoutes];
}
