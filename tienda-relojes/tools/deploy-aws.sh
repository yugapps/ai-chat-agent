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
#   publish   subida del build, invalidacion de cache y verificacion.
#   todo      prep y publish seguidos.
#
# Variables de entorno (o banderas --VAR=valor):
#   KB_BUCKET          nombre del bucket          (por defecto: kalabhairava-site)
#   KB_DOMAIN          dominio                   (por defecto: kalabhairava.co)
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

BUCKET="${KB_BUCKET:-kalabhairava-site}"
DOMAIN="${KB_DOMAIN:-kalabhairava.co}"
REGION="${KB_REGION:-us-east-1}"
PROFILE="${KB_PROFILE:-default}"
CERT_ARN="${KB_CERT_ARN:-}"
ZONE_ID="${KB_ZONE_ID:-}"
SKIP_CDN="${KB_SKIP_CDN:-0}"
DRY_RUN="${KB_DRY_RUN:-0}"
ESTADO="$RAIZ/.aws-deploy"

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
    aws_ s3api create-bucket --bucket "$BUCKET" \
      --create-bucket-configuration "LocationConstraint=$REGION" >/dev/null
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
  OAC_ID="$(aws_ s3api list-origin-access-controls --query \
    "OriginAccessControlList.Items[?OriginAccessControlOriginType=='s3'].Id | [0]" \
    --output text 2>/dev/null || echo "None")"
  if [ "$OAC_ID" = "None" ] || [ -z "$OAC_ID" ]; then
    gris "  creando el OAC"
    OAC_ID="$(aws_ s3api create-origin-access-control --origin-access-control-configuration \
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
    DIST_ID="$(aws_ cloudfront create-distribution --distribution-config \
      "CallerReference=kala-bhairava-$(date +%s),Comment=Kala Bhairava - biblioteca de relojería,Enabled=true,PriceClass=PriceClass_100,HttpVersion=http2,IsIPV6Enabled=true,Origins={Quantity=1,Items=[{Id=kala-bhairava-s3,DomainName=$BUCKET.s3.$REGION.amazonaws.com,OriginPath='',CustomHeaders={Quantity=0},ConnectionAttempts=3,ConnectionTimeout=10,OriginShield={Enabled=false},S3OriginConfig={OriginAccessIdentity='',OriginReadTimeout=30},OriginAccessControlId=$OAC_ID}]},DefaultCacheBehavior={TargetOriginId=kala-bhairava-s3,ViewerProtocolPolicy=redirect-to-https,AllowedMethods={Quantity=2,Items=[GET,HEAD],CachedMethods={Quantity=2,Items=[GET,HEAD]},Compress=true,CachePolicyId=$POLICY_CACHE,LambdaFunctionAssociations={Quantity=0},FunctionAssociations={Quantity=0}},CustomErrorResponses={Quantity=1,Items=[{ErrorCode=404,ResponsePagePath=/404.html,ResponseCode=404,ErrorCachingMinTTL=30}]},ViewerCertificate={CertificateSource=acm,CertificateArn=$CERT_ARN,MinimumProtocolVersion=TLSv1.2_2021,Certificate=},Aliases={Quantity=2,Items=[$DOMAIN,www.$DOMAIN]},Restrictions={GeoRestriction={RestrictionType=none,Quantity=0}},WebACLId=" \
      --query 'Distribution.Id' --output text)"
    verde "  distribucion creada: $DIST_ID"
  else
    verde "  distribucion existente: $DIST_ID"
  fi
  echo "$DIST_ID" > "$ESTADO.dist"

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

  # Los HTML, XML y TXT no se cachean: tienen que reflejar el build al momento.
  gris "  html, sitemap y robots (sin cache)"
  aws_ s3 sync out/ "s3://$BUCKET/" \
    --exclude "*" --include "*.html" --include "*.xml" --include "*.txt" \
    --cache-control "public, max-age=0, must-revalidate" --delete

  # Los recursos con hash en el nombre no cambian nunca: cache infinita.
  gris "  _next/static (immutable)"
  aws_ s3 sync out/ "s3://$BUCKET/" \
    --exclude "*" --include "_next/static/*" \
    --cache-control "public, max-age=31536000, immutable"

  gris "  fotos (immutable)"
  aws_ s3 sync out/ "s3://$BUCKET/" \
    --exclude "*" --include "fotos/*" \
    --cache-control "public, max-age=31536000, immutable"

  gris "  og.png e imagen suelta"
  aws_ s3 sync out/ "s3://$BUCKET/" \
    --exclude "*" --include "og.png" --include "*.ico" --include "*.svg" \
    --cache-control "public, max-age=86400"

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
  prep)    prep ;;
  publish) publicar ;;
  todo)    prep; publicar ;;
  *) rojo "Uso: $0 [prep|publish|todo]"; exit 1 ;;
esac
