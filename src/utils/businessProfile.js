import { initialContent } from './sanity.js';
const links = initialContent('SITE_APPEARANCE_QUERY')?.contactLinks ?? {};
export const GOOGLE_MAPS_URL = links.googleMapsUrl ?? '';
export const WORKSHOP_WHATSAPP = links.whatsappUrl ?? '';
export const WORKSHOP_INSTAGRAM = links.instagramUrl ?? '';
export const WORKSHOP_TIKTOK = links.tiktokUrl ?? '';
export const BUSINESS_SCHEMA = {
  '@context': 'https://schema.org', '@type': 'LocalBusiness', name: 'The Ring Experience',
  url: 'https://www.theringexperience.lk',
  logo: 'https://www.theringexperience.lk/the-ring-experience-logo.svg',
  description: 'Guided ring-making workshops, online ring design and custom jewellery in Negombo, Sri Lanka.',
  telephone: '+94 76 901 2344', email: 'theringexperience@gmail.com',
  address: { '@type': 'PostalAddress', streetAddress: '63/1 Porutota Rd', addressLocality: 'Negombo', postalCode: '11500', addressCountry: 'LK' },
  image: 'https://www.theringexperience.lk/uploads/negombo-workshop-hero.webp',
  areaServed: [
    { '@type': 'City', name: 'Negombo' },
    { '@type': 'Country', name: 'Sri Lanka' }
  ],
  knowsAbout: ['Ring-making workshops', 'Handmade sterling silver rings', 'Jewellery making', 'Sri Lankan gemstones', 'Custom wedding and engagement rings', '3D ring design'],
  ...(GOOGLE_MAPS_URL ? { hasMap: GOOGLE_MAPS_URL } : {}),
  sameAs: [GOOGLE_MAPS_URL, WORKSHOP_INSTAGRAM, WORKSHOP_TIKTOK].filter(Boolean),
}
