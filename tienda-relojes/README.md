# Kala Bhairava — Biblioteca de relojería

Archivo de diseño de relojería. Indexa **1.907 referencias** de **40 casas** y
**72 líneas de modelo**, con la ficha técnica de cada una y una lectura de qué
mirar en cada referencia.

No es una tienda: **no hay precios, no hay carrito, no hay pasarela de pago y
no se vende nada**. El propósito es estudiar y comparar.

---

## Puesta en marcha

```bash
npm install
npm run catalogo      # genera data/catalog.json a partir del catálogo sincronizado
npm run dev           # http://localhost:3000
```

Si partes de cero y no tienes `data/supplier-catalog.json`:

```bash
npm run sync          # descarga el catálogo del proveedor (1.907 referencias, ~40 s)
npm run fotos         # espeja las imágenes en public/fotos/ (~180 MB, opcional)
npm run catalogo      # normaliza al schema del sitio
npm run build         # export estático a out/
```

---

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Catalogo + verificación + export estático a `out/` |
| `npm run preview` | Sirve `out/` en el puerto 4321 (con 404 propio y gzip) |
| `npm run sync` | Descarga el catálogo del proveedor a `data/supplier-catalog.json` |
| `npm run fotos` | Espeja las imágenes a `public/fotos/` y genera `data/fotos.json` |
| `npm run catalogo` | Convierte el catálogo sincronizado al schema del sitio |
| `npm run check` | Verificación de cumplimiento del catálogo |
| `npm run check:text` | Verifica que el contenido no tenga texto corrupto |
| `npm run check:links` | Verifica que ningún enlace interno apunte a una página inexistente |
| `npm run check:movil` | Revisa 15 paginas en un movil de 390 px (emulacion real) |
| `npm run types` | TypeScript sin emitir |
| `npm run clean` | Borra `out/` y `.next/` |
| `npm run deploy:prep` | Crea bucket, OAC, certificado, CloudFront y DNS en AWS |
| `npm run deploy:publicar` | Sube el build a S3, invalida CloudFront y verifica |

Detalle del despliegue en [DEPLOY.md](./DEPLOY.md).

---

## Arquitectura

```
app/
  page.tsx              inicio de la biblioteca
  catalogo/             índice completo con filtros
  casas/ casa/[slug]/   guía de casa (40)
  lineas/ linea/[slug]/ guía de línea de modelo (72)
  referencia/[slug]/    ficha de referencia (1.907)
  guia/                 guía de relojería
  glosario/             glosario de términos
  nosotros/ privacidad/ terminos/ contacto/
components/
  reference-index.tsx   filtros + grid (cliente)
  reference-detail.tsx  galería (cliente)
  reference-card.tsx    tarjeta
  watch-face.tsx        esfera dibujada en SVG para cuando no hay foto
lib/
  catalog.ts            carga del catálogo en tiempo de build
  site.ts               marca y textos legales
content/
  editorial.json        notas de casa y línea (contenido propio)
tools/
  sync-catalog.mjs      descarga el catálogo del proveedor
  mirror-images.mjs     espeja y convierte las imágenes a WebP
  build-catalog.mjs     normaliza al schema del sitio
  check-compliance.mjs  reglas de publicación
  check-text.mjs        valida el texto editorial y el código
data/
  catalog.json          el único archivo que lee el sitio
```

### El schema no tiene precios

`data/catalog.json` no tiene ningún campo de precio. El script de sincronización
descarta `prices`, `price_html` y `on_sale` antes de escribir, y
`check-compliance.mjs` falla el build si aparece uno. No hay forma de que un
precio llegue al sitio.

### El índice se pide como asset, no va en el HTML

Las 1.907 referencias no viajan en el HTML de `/catalogo/`. El generador escribe
`public/catalogo.json` y el navegador lo pide con `fetch` (con un `<link
rel="preload">` para que llegue en paralelo).

La razón es el tamaño: con el índice dentro del HTML, esa página pesaba **1,18
MB** —y Next lo precargaba además desde el menú de todas las demás páginas,
como payload RSC—. Ahora el HTML pesa **94 KB** y el índice **706 KB**, que se
cachea como un asset estático y se reutiliza en toda la sesión.

El HTML del catálogo conserva un índice estático de casas y líneas para los
rastreadores, y las 1.907 fichas individuales siguen prerenderizadas y en el
sitemap.

### Los `Link` no precargan

En las rejillas de fichas y en el pie de página, `prefetch={false}`. Con 162
fichas en una página de casa, el prefetch automático descargaba **954 KB de
payload RSC en segundo plano**. En el menú de navegación sí se precarga, porque
son seis páginas livianas.

### Las imágenes

`npm run fotos` baja las fotos del proveedor, las convierte a WebP de 500 px y
las deja en `public/fotos/`. `data/fotos.json` mapea cada URL original a su ruta
local. El script prueba la cadena de variantes de WordPress (`-400x400`,
`-800x800`, `-768x768`, `-510x510` y el original) hasta que una responde, y
escribe el archivo de forma atómica para que un build concurrente nunca vea un
WebP a medias.

`public/fotos/` está en `.gitignore`: se regenera en cada despliegue.

---

## Reglas de publicación

`npm run check` aplica tres reglas:

1. **Sin precios.** Error bloqueante, siempre.
2. **Sin marcas de terceros.** Error bloqueante en modo `tienda`
   (`npm run check:tienda`); aviso en modo `libreria`, donde las marcas son
   justamente el objeto del archivo.
3. **Sin declaraciones de copia.** Error bloqueante en modo `tienda`.

El modo por defecto del build es `libreria`. Si en algún momento el catálogo
pasara a venderse, `npm run check:tienda` bloquea el build y explica qué
encontró.

---

## Antes de publicar

- [ ] Confirmar el número de WhatsApp en `lib/site.ts`
- [ ] Poner el dominio real en `NEXT_PUBLIC_SITE_URL` (lo usan el sitemap,
      el robots.txt, las URL canónicas y el `og:url` de cada página)
- [ ] Completar los datos legales de `lib/site.ts` (`company`)
- [ ] Revisar `content/editorial.json` y añadir notas para las casas y líneas
      que aún no tienen ficha
- [ ] Confirmar en Formspree que el dominio de publicación está autorizado
      (ajustes del formulario → dominios)
- [ ] Revisar el aviso legal de `app/terminos/page.tsx`

---

## Nota sobre las marcas

Los nombres de casas y modelos pertenecen a sus titulares. El sitio los usa de
forma informativa y editorial, y no está autorizado por ninguna de esas marcas.
Las imágenes provienen del catálogo público de un proveedor y se reproducen con
fines de estudio. Si buscas comprar un reloj original, la ruta es el
distribuidor autorizado: la sección de la [guía](./app/guia/page.tsx) explica
cómo verificar la autenticidad.
