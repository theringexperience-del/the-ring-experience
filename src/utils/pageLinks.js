// Public pages are served as directories. Keep query strings and fragments intact.
export function pageLink(href) {
  if (typeof href !== 'string') return href
  return href.replace(/^(\/[a-z0-9-]+(?:\/[a-z0-9-]+)*)(?=[?#]|$)/i, '$1/')
}

export const DESIGN_STUDIO_URL = '/studio/'

export function isStudioLink(href) {
  if (typeof href !== 'string') return false
  const path = href.split(/[?#]/, 1)[0].replace(/\/+$/, '')
  return path === '/studio' || path === 'https://www.theringexperience.lk/studio' ||
    /^(?:https?:\/\/(?:www\.)?theringexperience\.lk)?\/(?:design-your-ring|ring-sketch-prompt)$/i.test(path)
}
