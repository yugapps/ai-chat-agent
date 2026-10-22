#!/usr/bin/env bash
#
# deploy-aws.sh — publica Kala Bhairava en AWS (S3 + CloudFront + Route 53)
#
# Sigue el mismo esquema que los demas sitios de la cuenta:
#   S3 (acceso publico bloqueado) + CloudFront con S3 OAC + ACM + Route 53.
#
# Subcomandos:
#   prep      infraestructura: bucket, OAC, certificado, distribucion y DNS.
#             Solo se hace una vez.
#   temporal  lo mismo, pero sin dominio: usa el dominio propio de
#             CloudFront (dXXXX.cloudfront.net), que funciona de inmediato
#             con HTTPS y sin pagar un dominio. Es el paso previo a tener
#             el definitivo.
#   publish   subida del build, invalidacion de cache y verificacion.
#   todo      prep y publish seguidos.
#
# Variables de entorno (o banderas --VAR=valor):
#   KB_BUCKET          nombre del bucket          (por defecto: kalabhairava-site)
#   KB_DOMAIN          dominio                   (por defecto: relojes.goodinfluencemarketing.com)
#   KB_REGION          region                    (por defecto: us-east-1)
#   KB_PROFILE         perfil de AWS             (por defecto: default)
#   KB_CERT_ARN        ARN del certificado ACM    (si no, prep lo pide)
#   KB_ZONE_ID         hosted zone id de Route 53 (si no, prep lo busca)
#   KB_DIST_ID         id de la distribucion     (se recuerda en .aws-deploy)
#   KB_SKIP_CDN=1      no invalidar la cache de CloudFront
#   KB_DRY_RUN=1       no escribir nada, solo mostrar
#
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$RAIZ"

# Genera la configuracion de la distribucion como JSON.
#
# El formato abreviado de la CLI (--distribution-config "CallerReference=...")
# no aguanta este nivel de anidamiento, asi que se arma el JSON de verdad
# y se pasa con file://.
gen_dist_config() {
  local MODO="$1" OUT="$2" CERT="$3" DOMINIO_ALIAS="$4" ARN_FUNC="$5"
  node -e '
    const [bucket, region, oac, cert, modo, alias, out, arnFunc] = process.argv.slice(1);
    const acm = modo === "acm";
    const cfg = {
      CallerReference: "kala-bhairava-" + Date.now(),
      Comment: "Kala Bhairava - biblioteca de relojería",
      Enabled: true,
      PriceClass: "PriceClass_100",
      HttpVersion: "http2",
      IsIPV6Enabled: true,
      Origins: {
        Quantity: 1,
        Items: [
          {
            Id: "kala-bhairava-s3",
            DomainName: bucket + ".s3." + region + ".amazonaws.com",
            OriginPath: "",
            CustomHeaders: { Quantity: 0 },
            ConnectionAttempts: 3,
            ConnectionTimeout: 10,
            OriginShield: { Enabled: false },
            S3OriginConfig: { OriginAccessIdentity: "", OriginReadTimeout: 30 },
            OriginAccessControlId: oac,
          },
        ],
      },
      DefaultCacheBehavior: {
        TargetOriginId: "kala-bhairava-s3",
        ViewerProtocolPolicy: "redirect-to-https",
        AllowedMethods: {
          Quantity: 2,
          Items: ["GET", "HEAD"],
          CachedMethods: { Quantity: 2, Items: ["GET", "HEAD"] },
        },
        Compress: true,
        CachePolicyId: "658327ea-f89d-4fab-a63d-7e88639e58f6",
        FunctionAssociations: arnFunc
          ? {
              Quantity: 1,
              Items: [
                {
                  FunctionARN: arnFunc,
                  EventType: "viewer-request",
                },
              ],
            }
          : { Quantity: 0 },
      },
      CustomErrorResponses: {
        Quantity: 2,
        Items: [
          {
            ErrorCode: 404,
            ResponsePagePath: "/404.html",
            ResponseCode: "404",
            ErrorCachingMinTTL: 30,
          },
          {
            ErrorCode: 403,
            ResponsePagePath: "/404.html",
            ResponseCode: "404",
            ErrorCachingMinTTL: 30,
          },
        ],
      },
      ViewerCertificate: acm
        ? {
            CertificateSource: "acm",
            ACMCertificateArn: cert,
            SSLSupportMethod: "sni-only",
            MinimumProtocolVersion: "TLSv1.2_2021",
            Certificate: cert,
            CertificateSource: "acm",
          }
        : {
            CloudFrontDefaultCertificate: true,
            CertificateSource: "cloudfront",
            MinimumProtocolVersion: "TLSv1",
            Certificate: "",
          },
      Aliases: acm
        ? { Quantity: 2, Items: [alias, "www." + alias] }
        : { Quantity: 0, Items: [] },
      Restrictions: { GeoRestriction: { RestrictionType: "none", Quantity: 0 } },
      WebACLId: "",
    };
    require("fs").writeFileSync(out, JSON.stringify(cfg, null, 2));
  ' "$BUCKET" "$REGION" "$OAC_ID" "$CERT" "$MODO" "$DOMINIO_ALIAS" "$OUT" "$ARN_FUNC"
  gris "  configuracion escrita en $OUT"
}

BUCKET="${KB_BUCKET:-kalabhairava-site}"
DOMAIN="${KB_DOMAIN:-relojes.goodinfluencemarketing.com}"
REGION="${KB_REGION:-us-east-1}"
PROFILE="${KB_PROFILE:-default}"
CERT_ARN="${KB_CERT_ARN:-}"
ZONE_ID="${KB_ZONE_ID:-}"
SKIP_CDN="${KB_SKIP_CDN:-0}"
DRY_RUN="${KB_DRY_RUN:-0}"
ESTADO="$RAIZ/.aws-deploy"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Politica cache gestionada de AWS: CachingOptimized
POLICY_CACHE="658327ea-f89d-4fab-a63d-7e88639e58f6"

rojo() { printf '\033[31m%s\033[0m\n' "$*"; }
verde() { printf '\033[32m%s\033[0m\n' "$*"; }
gris() { printf '\033[90m%s\033[0m\n' "$*"; }
titulo() { printf '\n\033[1m%s\033[0m\n\n' "$*"; }

aws_() {
  if [ "$DRY_RUN" = "1" ]; then
    gris "  (dry-run) aws $*"
    return 0
  fi
  aws --profile "$PROFILE" --region "$REGION" "$@"
}

# ============================================================
# Preparacion
# ============================================================

prep() {
  titulo "1. Bucket S3"

  if aws_ s3api head-bucket --bucket "$BUCKET" >/dev/null 2>&1; then
    verde "  el bucket ya existe: s3://$BUCKET"
  else
    gris "  creando s3://$BUCKET en $REGION"
    # us-east-1 es la region por defecto y no acepta LocationConstraint
    if [ "$REGION" = "us-east-1" ]; then
      aws_ s3api create-bucket --bucket "$BUCKET" >/dev/null
    else
      aws_ s3api create-bucket --bucket "$BUCKET" \
        --create-bucket-configuration "LocationConstraint=$REGION" >/dev/null
    fi
    verde "  bucket creado"
  fi

  # El acceso publico va bloqueado: el bucket solo se sirve por CloudFront
  aws_ s3api put-public-access-block --bucket "$BUCKET" \
    --public-access-block-configuration \
    "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true" >/dev/null
  gris "  acceso publico bloqueado"

  # Versionado por si hay que volver atras
  aws_ s3api put-bucket-versioning --bucket "$BUCKET" \
    --versioning-configuration Status=Enabled >/dev/null
  gris "  versionado activado"

  titulo "2. S3 Origin Access Control"
  OAC_ID="$(aws_ cloudfront list-origin-access-controls --query \
    "OriginAccessControlList.Items[?OriginAccessControlOriginType=='s3'].Id | [0]" \
    --output text 2>/dev/null || echo "None")"
  if [ "$OAC_ID" = "None" ] || [ -z "$OAC_ID" ]; then
    gris "  creando el OAC"
    OAC_ID="$(aws_ cloudfront create-origin-access-control --origin-access-control-configuration \
      "Name=kala-bhairava-oac,OriginAccessControlOriginType=s3,SigningBehavior=always,SigningProtocol=sigv4" \
      --query 'OriginAccessControl.Id' --output text)"
    verde "  OAC creado: $OAC_ID"
  else
    verde "  OAC ya existe: $OAC_ID"
  fi
  echo "$OAC_ID" > "$ESTADO.oac"

  titulo "3. Certificado ACM (us-east-1)"
  if [ -z "$CERT_ARN" ]; then
    CERT_ARN="$(aws_ acm list-certificates --query \
      "CertificateSummaryList[?DomainName=='$DOMAIN' && Status=='ISSUED'].CertificateArn | [0]" \
      --output text 2>/dev/null || echo "None")"
  fi
  if [ -z "$CERT_ARN" ] || [ "$CERT_ARN" = "None" ]; then
    gris "  no hay certificado para $DOMAIN; se pide uno nuevo"
    CERT_ARN="$(aws_ acm request-certificate --domain-name "$DOMAIN" \
      --domain-name "www.$DOMAIN" --validation-method DNS \
      --query CertificateArn --output text)"
    verde "  certificado pedido: $CERT_ARN"
    gris "  falta validarlo en DNS; el script lo hace en el paso 4"
  else
    verde "  certificado: $CERT_ARN"
  fi
  echo "$CERT_ARN" > "$ESTADO.cert"

  titulo "4. Validacion del certificado en Route 53"
  ZONE_ID="$(buscar_zona || true)"
  if [ -z "$ZONE_ID" ]; then
    rojo "  no se encontro la hosted zone de $DOMAIN en Route 53"
    rojo "  crea la zona primero, o exporta KB_ZONE_ID"
    return 1
  fi
  verde "  hosted zone: $ZONE_ID"
  echo "$ZONE_ID" > "$ESTADO.zone"

  # CNAME de validacion del ACM
  for REC in $(aws_ acm describe-certificate --certificate-arn "$CERT_ARN" --query \
    "Certificate.DomainValidationOptions[].ResourceRecord" --output text 2>/dev/null || true); do
    NOMBRE="$(echo "$REC" | awk '{print $1}')"
    VALOR="$(echo "$REC" | awk '{print $2}')"
    if [ -n "$NOMBRE" ] && [ -n "$VALOR" ]; then
      gris "  registro de validacion: $NOMBRE"
      upsert_dns "$NOMBRE" "$VALOR" CNAME 300
    fi
  done

  titulo "5. Distribucion de CloudFront"
  DIST_ID="$(cat "$ESTADO.dist" 2>/dev/null || echo "")"
  if [ -z "$DIST_ID" ]; then
    gris "  creando la distribucion"
    ARN_FUNC="$(crear_funcion_indices)"
    gen_dist_config acm "$TMP/dist.json" "$CERT_ARN" "$DOMAIN" "$ARN_FUNC"
    DIST_ID="$(aws_ cloudfront create-distribution --distribution-config "file://$TMP/dist.json" --query 'Distribution.Id' --output text)"
    verde "  distribucion creada: $DIST_ID"
  else
    verde "  distribucion existente: $DIST_ID"
  fi
  echo "$DIST_ID" > "$ESTADO.dist"
  politica_bucket "$DIST_ID"

  # La distribucion tarda unos minutos en desplegar
  gris "  esperando a que la distribucion esté desplegada…"
  for i in $(seq 1 40); do
    ESTADO_DIST="$(aws_ cloudfront get-distribution --id "$DIST_ID" --query 'Distribution.Status' --output text 2>/dev/null || echo InProgress)"
    if [ "$ESTADO_DIST" = "Deployed" ]; then
      verde "  desplegada"
      break
    fi
    sleep 15
  done

  DOMINIO_CF="$(aws_ cloudfront get-distribution --id "$DIST_ID" --query 'Distribution.DomainName' --output text)"
  echo "$DOMINIO_CF" > "$ESTADO.cfdomain"

  titulo "6. Registros DNS"
  upsert_dns "$DOMAIN." "$DOMINIO_CF" A 300
  upsert_dns "www.$DOMAIN." "$DOMINIO_CF" A 300

  verde ""
  verde "Infraestructura lista. Revisa que el certificado esté validado y"
  verde "luego sube el sitio con:  npm run deploy:publicar"
  gris "  CloudFront: https://$DOMINIO_CF"
  gris "  Bucket:     s3://$BUCKET"
}

buscar_zona() {
  if [ -n "$ZONE_ID" ]; then echo "$ZONE_ID"; return 0; fi
  if [ -f "$ESTADO.zone" ]; then cat "$ESTADO.zone"; return 0; fi
  aws_ route53 list-hosted-zones --query \
    "HostedZones[?Name=='$DOMAIN.'].Id | [0]" --output text 2>/dev/null | head -1
}

# upsert_dns NOMBRE VALOR TIPO [TTL]
upsert_dns() {
  local NOMBRE="$1" VALOR="$2" TIPO="$3" TTL="${4:-300}"
  local ZONA; ZONA="$(buscar_zona)"
  if [ -z "$ZONA" ] || [ "$ZONA" = "None" ]; then
    gris "  (sin hosted zone: se omite $NOMBRE)"
    return 0
  fi
  local CAMPO="ResourceRecords[0].Value"
  local VALOR_JSON="\"$VALOR\""
  if [ "$TIPO" = "A" ]; then
    VALOR_JSON="{\"AliasTarget\":{\"HostedZoneId\":\"$ZONA\",\"DNSName\":\"$VALOR\",\"EvaluateTargetHealth\":false},\"EvaluateTargetHealth\":false}"
  fi
  gris "  $TIPO $NOMBRE -> $VALOR"
  aws_ route53 change-resource-record-sets --hosted-zone-id "$ZONA" --change-batch \
    "{Changes:[{Action:UPSERT,ResourceRecordSet:{Name:\"$NOMBRE\",Type:$TIPO,$CAMPO:$VALOR_JSON,TTL:$TTL}}]}" >/dev/null
}


# Crea (o reutiliza) la CloudFront Function que resuelve los indices de
# directorio, y devuelve su ARN.
crear_funcion_indices() {
  local NOMBRE="kala-bhairava-index"
  local ARN
  ARN="$(aws_ cloudfront list-functions --query "FunctionList.Items[?Name=='$NOMBRE' && FunctionMetadata.Stage=='LIVE'].FunctionMetadata.FunctionARN | [0]" --output text 2>/dev/null || echo None)"
  if [ "$ARN" = "None" ] || [ -z "$ARN" ]; then
    gris "  creando la funcion $NOMBRE"
    # El codigo va en base64 simple: la CLI lo comprime con zlib por su cuenta.
    # Si se comprime aqui, CloudFront responde 503 en todas las rutas.
    node -e "require('fs').writeFileSync(process.argv[2], Buffer.from(require('fs').readFileSync('tools/cf-function-index.js')).toString('base64'))" "$TMP/funcion.b64"
    aws_ cloudfront create-function --name "$NOMBRE" \
      --function-config "Comment=Resuelve los indices de directorio de Kala Bhairava,Runtime=cloudfront-js-2.0" \
      --function-code "file://$TMP/funcion.b64" >/dev/null
    ETAG="$(aws_ cloudfront describe-function --name "$NOMBRE" --stage DEVELOPMENT --query 'ETag' --output text)"
    aws_ cloudfront publish-function --name "$NOMBRE" --if-match "$ETAG" >/dev/null
    ARN="$(aws_ cloudfront list-functions --query "FunctionList.Items[?Name=='$NOMBRE' && FunctionMetadata.Stage=='LIVE'].FunctionMetadata.FunctionARN | [0]" --output text)"
    verde "  funcion creada y publicada: $ARN"
  else
    echo "$ARN"
  fi
}

# Politica del bucket: permite que CloudFront lea los objetos, y solo desde
# esta distribucion. Sin esto, S3 responde 403 y CloudFront lo traduce en 403.
politica_bucket() {
  local DIST="$1"
  local CUENTA; CUENTA="$(aws_ sts get-caller-identity --query Account --output text 2>/dev/null || echo "")"
  if [ -z "$CUENTA" ]; then
    rojo "  no se pudo obtener la cuenta de AWS"
    return 1
  fi
  gris "  aplicando la politica de lectura para la distribucion $DIST"
  cat > "$TMP/policy.json" <<JSON
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowCloudFrontServicePrincipalReadOnly",
      "Effect": "Allow",
      "Principal": { "Service": "cloudfront.amazonaws.com" },
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::$BUCKET/*",
      "Condition": {
        "StringEquals": {
          "AWS:SourceArn": "arn:aws:cloudfront::$CUENTA:distribution/$DIST"
        }
      }
    }
  ]
}
JSON
  aws_ s3api put-bucket-policy --bucket "$BUCKET" --policy "file://$TMP/policy.json" >/dev/null
  verde "  politica aplicada"
}

# ============================================================
# Dominio temporal: el de CloudFront, sin comprar dominio
# ============================================================

temporal() {
  titulo "1. Bucket S3"
  if aws_ s3api head-bucket --bucket "$BUCKET" >/dev/null 2>&1; then
    verde "  el bucket ya existe: s3://$BUCKET"
  else
    gris "  creando s3://$BUCKET en $REGION"
    # us-east-1 es la region por defecto y no acepta LocationConstraint
    if [ "$REGION" = "us-east-1" ]; then
      aws_ s3api create-bucket --bucket "$BUCKET" >/dev/null
    else
      aws_ s3api create-bucket --bucket "$BUCKET" \
        --create-bucket-configuration "LocationConstraint=$REGION" >/dev/null
    fi
    verde "  bucket creado"
  fi

  aws_ s3api put-public-access-block --bucket "$BUCKET" \
    --public-access-block-configuration \
    "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true" >/dev/null
  aws_ s3api put-bucket-versioning --bucket "$BUCKET" \
    --versioning-configuration Status=Enabled >/dev/null
  gris "  acceso publico bloqueado y versionado activado"

  titulo "2. S3 Origin Access Control"
  OAC_ID="$(aws_ cloudfront list-origin-access-controls --query \
    "OriginAccessControlList.Items[?OriginAccessControlOriginType=='s3'].Id | [0]" \
    --output text 2>/dev/null || echo "None")"
  if [ "$OAC_ID" = "None" ] || [ -z "$OAC_ID" ]; then
    gris "  creando el OAC"
    OAC_ID="$(aws_ cloudfront create-origin-access-control --origin-access-control-configuration \
      "Name=kala-bhairava-oac,OriginAccessControlOriginType=s3,SigningBehavior=always,SigningProtocol=sigv4" \
      --query 'OriginAccessControl.Id' --output text)"
    verde "  OAC creado: $OAC_ID"
  else
    verde "  OAC ya existe: $OAC_ID"
  fi
  echo "$OAC_ID" > "$ESTADO.oac"

  titulo "3. Distribucion de CloudFront (dominio temporal)"
  DIST_ID="$(cat "$ESTADO.dist" 2>/dev/null || echo "")"
  if [ -z "$DIST_ID" ]; then
    gris "  creando la distribucion"
    ARN_FUNC="$(crear_funcion_indices)"
    gen_dist_config cloudfront "$TMP/dist.json" "" "" "$ARN_FUNC"
    DIST_ID="$(aws_ cloudfront create-distribution --distribution-config "file://$TMP/dist.json" --query 'Distribution.Id' --output text)"
    verde "  distribucion creada: $DIST_ID"
  else
    verde "  distribucion existente: $DIST_ID"
  fi
  echo "$DIST_ID" > "$ESTADO.dist"
  politica_bucket "$DIST_ID"

  gris "  esperando a que la distribucion esté desplegada…"
  for i in $(seq 1 40); do
    ESTADO_DIST="$(aws_ cloudfront get-distribution --id "$DIST_ID" --query 'Distribution.Status' --output text 2>/dev/null || echo InProgress)"
    if [ "$ESTADO_DIST" = "Deployed" ]; then
      verde "  desplegada"
      break
    fi
    sleep 15
  done

  DOMINIO_CF="$(aws_ cloudfront get-distribution --id "$DIST_ID" --query 'Distribution.DomainName' --output text)"
  echo "$DOMINIO_CF" > "$ESTADO.cfdomain"

  verde ""
  verde "  Dominio temporal: https://$DOMINIO_CF"
  gris ""
  gris "  Este nombre lo genera AWS y funciona ya, con HTTPS. Cuando tengas el"
  gris "  definitivo, ejecuta 'npm run deploy:prep' con KB_DOMAIN y ese script"
  gris "  añade el alias, pide el certificado ACM y actualiza el DNS."
  gris ""
  gris "  Recuerda reconstruir con el dominio temporal para que el sitemap y"
  gris "  las URL canonicas apunten aqui:"
  gris "    NEXT_PUBLIC_SITE_URL=https://$DOMINIO_CF npm run build"
}

# ============================================================
# Publicacion
# ============================================================

publicar() {
  if [ ! -d "$RAIZ/out" ]; then
    rojo "  no existe out/. Ejecuta primero: npm run build"
    return 1
  fi

  titulo "1. Verificacion previa"
  node tools/check-links.mjs
  node tools/check-compliance.mjs --modo=libreria | tail -3
  verde "  verificado"

  titulo "2. Subida a S3"

  # ORDEN IMPORTANTE: primero los assets, despues el HTML.
  # El HTML lleva el hash del CSS y de los scripts en su nombre. Si se sube
  # el HTML antes que los assets, el sitio queda un rato servido sin estilos,
  # porque el HTML nuevo apunta a un CSS que todavia no existe en el bucket.
  # Con este orden, el HTML que se publica siempre tiene sus assets delante.

  # Los recursos con hash en el nombre no cambian nunca: cache infinita.
  gris "  _next/static (immutable)"
  aws_ s3 sync out/ "s3://$BUCKET/" \
    --exclude "*" --include "_next/static/*" \
    --cache-control "public, max-age=31536000, immutable" --no-progress

  gris "  fotos (immutable)"
  aws_ s3 sync out/ "s3://$BUCKET/" \
    --exclude "*" --include "fotos/*" \
    --cache-control "public, max-age=31536000, immutable" --no-progress

  gris "  imagenes sueltas y video (immutable)"
  aws_ s3 sync out/ "s3://$BUCKET/" \
    --exclude "*" --include "og.png" --include "*.ico" --include "*.svg" \
    --include "*.mp4" --include "*.webm" --include "*.jpg" \
    --cache-control "public, max-age=31536000, immutable" --no-progress

  # El HTML, XML, TXT y JSON no se cachean: tienen que reflejar el build al
  # momento. Este es el ultimo paso a proposito.
  gris "  html, sitemap, robots e indice (sin cache)"
  aws_ s3 sync out/ "s3://$BUCKET/" \
    --exclude "*" --include "*.html" --include "*.xml" --include "*.txt" --include "*.json" \
    --cache-control "public, max-age=0, must-revalidate" --delete --no-progress

  verde "  subida completa"

  titulo "3. Invalidacion de la cache de CloudFront"
  DIST_ID="$(cat "$ESTADO.dist" 2>/dev/null || echo "")"
  if [ "$SKIP_CDN" = "1" ] || [ -z "$DIST_ID" ]; then
    gris "  (omitida)"
  else
    aws_ cloudfront create-invalidation --distribution-id "$DIST_ID" \
      --paths "/*" --query 'Invalidation.Id' --output text
    verde "  cache invalidada"
  fi

  titulo "4. Comprobacion"
  DOMINIO_CF="$(cat "$ESTADO.cfdomain" 2>/dev/null || echo "")"
  if [ -n "$DOMINIO_CF" ]; then
    for ruta in / /catalogo/ /disenos/ /sitemap.xml /robots.txt; do
      CODIGO="$(curl -s -o /dev/null -w '%{http_code}' "https://$DOMINIO_CF$ruta" 2>/dev/null || echo "—")"
      printf '  %-16s %s\n' "$ruta" "$CODIGO"
    done
  fi
  verde ""
  verde "Publicado. Si el dominio ya apunta, en unos minutos responde."
}

# ============================================================

case "${1:-todo}" in
  prep)     prep ;;
  temporal) temporal ;;
  publish) publicar ;;
  todo)    prep; publicar ;;
  *) rojo "Uso: $0 [prep|publish|todo]"; exit 1 ;;
esac
