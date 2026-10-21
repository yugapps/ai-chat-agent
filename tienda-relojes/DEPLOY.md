# Publicar en AWS

Kala Bhairava es un export estatico de Next.js: la carpeta `out/` es el sitio
completo y se sirve tal cual desde S3 detrás de CloudFront. No hay servidor, ni
base de datos, ni Node en producción.

Sigue el mismo esquema que los demás sitios de la cuenta:

```
Route 53  →  CloudFront  →  S3 (acceso público bloqueado, OAC)
                ↑
            ACM (TLS)
```

---

## Una sola vez: preparar la infraestructura

```bash
export KB_DOMAIN=kalabhairava.co
export KB_BUCKET=kalabhairava-site
npm run deploy:prep
```

El script hace, en este orden:

1. **Bucket S3** en `us-east-1`, con el acceso público bloqueado y versionado
   activado (por si hay que volver atrás).
2. **S3 Origin Access Control**, para que solo CloudFront pueda leer el bucket.
3. **Certificado ACM** en `us-east-1` para el dominio y `www`. Si ya existe
   uno válido, lo reutiliza.
4. **Validación del certificado** en Route 53 (los CNAME `_xxxx.acm-validations`).
5. **Distribución de CloudFront** con la misma configuración que el resto de
   sitios: `CachingOptimized`, `redirect-to-https`, `GET`/`HEAD`, compresión
   activada, `PriceClass_100`, HTTP/2, IPv6, y el 404 propio en `/404.html`.
6. **Registros DNS** de tipo A (apex y `www`) apuntando a CloudFront.

Tarda unos minutos: CloudFront despliega la distribución y el certificado
necesita validarse. Para comprobar que el certificado quedó bien:

```bash
aws acm describe-certificate --certificate-arn <ARN> \
  --query 'Certificate.Status' --output text
```

Debe decir `ISSUED`.

### Variables de entorno

| Variable | Por defecto | Para qué |
|---|---|---|
| `KB_BUCKET` | `kalabhairava-site` | Nombre del bucket |
| `KB_DOMAIN` | `kalabhairava.co` | Dominio |
| `KB_REGION` | `us-east-1` | Región del bucket |
| `KB_PROFILE` | `default` | Perfil de AWS |
| `KB_CERT_ARN` | — | ACMArn existente, si ya lo tienes |
| `KB_ZONE_ID` | se busca solo | Hosted zone de Route 53 |
| `KB_SKIP_CDN` | `0` | Poner a `1` para no invalidar la cache |
| `KB_DRY_RUN` | `0` | Poner a `1` para ver los comandos sin ejecutar nada |

---

## Cada vez que cambias algo: publicar

```bash
npm run build
npm run deploy:publicar
```

El script:

1. **Verifica el build** antes de tocar nada: comprueba los enlaces internos, que
   no haya precios en el catálogo y que el texto no esté corrupto. Si algo falla,
   no sube.
2. **Sube a S3 con las cabeceras de cache correctas**:

   | Qué | Cache-Control |
   |---|---|
   | `*.html`, `*.xml`, `*.txt` | `public, max-age=0, must-revalidate` |
   | `_next/static/**` | `public, max-age=31536000, immutable` |
   | `fotos/**` | `public, max-age=31536000, immutable` |
   | `og.png`, `.ico`, `.svg` | `public, max-age=86400` |

   Los HTML no se cachean para que un cambio se vea de inmediato. Los bundles de
   Next y las fotos llevan hash en el nombre, así que nunca cambian: un año de
   cache.

   El paso de los HTML es el único con `--delete`: borra del bucket las páginas
   que ya no existen en el build. Los filtros garantizan que solo se puede
   borrar HTML, nunca las fotos ni los assets.
3. **Invalida la cache de CloudFront** (`/*`) para que el HTML nuevo se vea sin
   esperar.
4. **Comprueba** que las rutas principales responden.

---

## Antes de publicar: el dominio

El dominio se fija en el build con `NEXT_PUBLIC_SITE_URL`. Si no lo defines, se
usa `https://kalabhairava.co`.

```bash
NEXT_PUBLIC_SITE_URL=https://kalabhairava.co npm run build
```

Ese valor se usa en el `sitemap.xml`, en el `robots.txt`, en las URL canónicas
y en el `og:og:url` de cada página. Si cambias el dominio, cámbialo también en
la distribución de CloudFront (alias) y en los registros de Route 53.

---

## Después de publicar: la lista

- [ ] `aws s3 ls s3://kalabhairava-site --recursive | wc -l` → más de 20.000 objetos
- [ ] `curl -I https://kalabhairava.co/` → 200
- [ ] `curl -I https://kalabhairava.co/catalogo/` → 200
- [ ] `curl -I https://kalabhairava.co/fotos/<una-foto>.webp` → 200 y
      `cache-control: public, max-age=31536000, immutable`
- [ ] `curl -I https://kalabhairava.co/robots.txt` → 200
- [ ] `https://www.google.com/search?q=site:kalabhairava.co` → indexando
- [ ] Enviar el sitemap en Search Console:
      `https://kalabhairava.co/sitemap.xml`

---

## Coste

| Servicio | Coste |
|---|---|
| S3 | ~$0,023/GB al mes (242 MB de fotos ≈ céntimos) + peticiones |
| CloudFront | 1 TB de transferencia ≈ $0,085/GB |
| Route 53 | $0,50 por zonaHosted + $0,50 por millón de consultas |
| ACM | gratis |
| Certificate Manager + Route 53 | gratis |

El total está muy por debajo de un dólar al mes para el tráfico de un sitio
personal. Lo que más cuesta no es el almacenamiento: es la transferencia, y
CloudFront la comprime (el HTML baja de 94 KB a 13 KB con gzip).

---

## Problemas frecuentes

**"La web carga pero sin estilos"** — falta el `Content-Type` correcto o la
política de cache está sirviendo un CSS viejo. Invalida `/*` y revisa que
`_next/static/` tenga `immutable`.

**"Sale la página de error del servidor en vez de la 404 del sitio"** — estás
sirviendo el bucket por el endpoint de S3 en vez de por CloudFront. El endpoint
`bucket.s3-website...` no sirve `404.html`; el REST sí, con el código correcto.
Usa siempre CloudFront delante.

**"El certificado no valida"** — los registros CNAME `_xxxx.acm-validations` no
se propagación o no se crearon. Revísalos en Route 53 y espera la propagación
(unos minutos).

**"Los enlaces internos dan 404"** — `npm run build` ya verifica los 152.000
enlaces antes de generar nada, así que esto no debería pasar. Si ocurre en
producción, casi siempre es que se subió una versión vieja de `out/`.
