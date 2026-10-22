/**
 * CloudFront Function: indice de directorio y redireccion de www.
 *
 * Dos cosas, en el orden de viewer-request:
 *
 * 1. Si el host es www.relojes.goodinfluencemarketing.com, responde 301
 *    hacia el dominio sin www. La redireccion va aqui y no en Route 53
 *    porque Route 53 no sabe redirigir: solo resuelve nombres.
 *
 * 2. S3 no sabe lo que es un directorio. Si pides /catalogo/, busca una
 *    clave llamada literalmente "catalogo/" y no la encuentra: 403. El
 *    endpoint de website de S3 si lo resuelve, pero obligaria a dejar el
 *    bucket publico. Con esta funcion, CloudFront reescribe la peticion a
 *    /catalogo/index.html antes de ir al origen.
 *
 *    /catalogo/        -> /catalogo/index.html
 *    /casa/rolex/      -> /casa/rolex/index.html
 *    /fotos/x.webp     -> sin cambios (ya tiene extension)
 *    /sitemap.xml      -> sin cambios
 *
 * Runtime: cloudfront-js-2.0
 *
 * IMPORTANTE: el runtime 2.0 es ES5.1. No existe String.prototype.endsWith
 * ni startsWith, y usarlos hace que la funcion reviente y CloudFront
 * responda 503 en todas las peticiones. Solo ES5.
 */
function handler(event) {
  var request = event.request;
  var host = request.headers.host.value;
  var uri = request.uri;

  if (host === "www.relojes.goodinfluencemarketing.com") {
    return {
      statusCode: 301,
      statusDescription: "Moved Permanently",
      headers: {
        location: {
          value: "https://relojes.goodinfluencemarketing.com" + uri,
        },
        "cache-control": {
          value: "max-age=3600",
        },
      },
    };
  }

  var last = uri.charAt(uri.length - 1);
  if (last === "/") {
    request.uri = uri + "index.html";
  } else if (uri.indexOf(".") === -1) {
    request.uri = uri + "/index.html";
  }

  return request;
}
