import { clientFallbacks } from '../content/clientFallback.js';
import { currentWorkshopPackages } from '../content/workshopPackages.js';
import { mergeWorkshopFaqs } from '../content/workshopFaqs.js';
import { updateVisitorGuides } from '../content/visitorGuides.js';
function fillMissing(fallback, value) {
  if (value === null || value === undefined) return fallback;
  if (fallback && value && typeof fallback === 'object' && typeof value === 'object' && !Array.isArray(fallback) && !Array.isArray(value)) {
    return Object.fromEntries([...new Set([...Object.keys(fallback), ...Object.keys(value)])].map(key => [key, fillMissing(fallback[key], value[key])]));
  }
  return value;
}
export const withClientFallback = (type, value) => {
  const content = fillMissing(clientFallbacks[type], value);
  // Keep retired stock and concept imagery out of the initial page data.
  if (type === 'ABOUT_US_QUERY' && content?.approach?.image?.includes?.('efc19b90ac3ffe8363b2bb9f21308ad5c131f8b6'))
    return { ...content, approach:{...content.approach, image:'/uploads/negombo-ring-making-bench.webp'} };
  if (type === 'CLIENT_GALLERY_QUERY' && Array.isArray(content?.photos))
    return { ...content, photos:content.photos.filter(p => !p?.image?.includes?.('4d5a6702b754c78908bd5abf3cf47dd198f71ef2')) };
  if (type === 'GEMSTONES_PAGE_QUERY' && Array.isArray(content?.gemstones))
    return { ...content, gemstones:content.gemstones.map(({image,...stone}) => stone) };
  if (type === 'OFFERS_PAGE_QUERY' && content?.hero?.backgroundImage?.includes?.('edb21395eaab344bebb9564c0195e359d5341206'))
    return { ...content, hero:{...content.hero,backgroundImage:'/uploads/negombo-ring-making-bench.webp'}, packages:currentWorkshopPackages(content.packages) };
  if (type === 'OFFERS_PAGE_QUERY' && content) return { ...content, packages: currentWorkshopPackages(content.packages) };
  if (type === 'JOURNAL_POSTS_QUERY') return updateVisitorGuides(content, clientFallbacks[type]);
  if (type === 'FAQ_PAGE_QUERY' && content) return { ...content, items: mergeWorkshopFaqs(content.items) };
  return content ?? null;
};
export function useClientImage(event, fallback) {
  const image = event.target;
  if (!fallback || !image) return;
  const url = new URL(fallback, image.ownerDocument.baseURI).href;
  if (image.src === url) return;
  image.removeAttribute('srcset');
  image.src = url;
}
