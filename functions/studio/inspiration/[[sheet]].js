// Keep archived illustration sheets out of the static asset cache even if
// an old gallery page or bookmark asks for one by its original URL.
export function onRequest() {
  return new Response(null, {
    status: 410,
    headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  })
}
