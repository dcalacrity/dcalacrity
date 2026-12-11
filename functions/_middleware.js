/**
 * Cloudflare Pages middleware — D.C Alacrity marketing site
 *
 * Canonical host is dcalacrity.com.
 * www → apex: requires a DNS record for www (see README). Once www hits this
 * Pages project, this middleware (and public/_redirects) 301 to apex.
 * /pure belongs to the purealacrity Worker. The one exception: bare /pure with
 * a query string misses the Worker route and lands here, so it is forwarded.
 */

const CANONICAL_HOST = 'dcalacrity.com';

function securityHeaders() {
  return {
    'X-Frame-Options': 'SAMEORIGIN',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  };
}

function withHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(securityHeaders())) {
    headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const host = url.hostname.toLowerCase();

  if (host === 'www.dcalacrity.com') {
    return Response.redirect(`https://${CANONICAL_HOST}${url.pathname}${url.search}`, 301);
  }

  // /pure belongs to the purealacrity Worker, but its route doesn't match when a
  // query string is attached (Instagram adds ?fbclid=… to every link), so the
  // request lands here and 404s. Hand it to /pure/ with the query intact; the
  // Worker's /pure/* route catches that.
  if (url.pathname === '/pure' || url.pathname === '/pure.html') {
    return Response.redirect(`https://${CANONICAL_HOST}/pure/${url.search}`, 301);
  }

  const response = await context.next();
  return withHeaders(response);
}
