// Public pages are served as directories. Keep query strings and fragments intact.
export function pageLink(href) {
  if (typeof href !== 'string') return href
  return href.replace(/^(\/[a-z0-9-]+(?:\/[a-z0-9-]+)*)(?=[?#]|$)/i, '$1/')
}
