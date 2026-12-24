export function currentWorkshopPackages(cmsPackages = []) {
  if (!Array.isArray(cmsPackages)) return [];
  return cmsPackages.filter(pkg => pkg?.isVisible !== false).map(pkg => {
    if (pkg.key === 'essential') return {
      ...pkg,
      summary: 'Make your own simple silver ring. 3g of sterling silver and jeweller guidance included.',
      idealFor: 'Simple ring designs you make yourself.',
      highlights: pkg.highlights?.map(item => item.replace(/\b4g of sterling silver\b/g, '3g of sterling silver'))
    };
    if (pkg.key === 'signature') return {
      ...pkg,
      summary: 'Make your own gemstone ring. 5g of silver, LKR 5,000 toward one gemstone and a standard setting included.',
      highlights: pkg.highlights?.map(item => item.replace(/\b6g of sterling silver\b/g, '5g of sterling silver'))
    };
    return pkg;
  });
}

// Interpret only explicit, whole-rupee, per-person prices. A quote or range
// remains readable on the card and is never advertised as a fixed amount.
export function pricePerPerson(pkg) {
  const match = pkg?.tag?.match(/^LKR\s+(\d{1,3}(?:,\d{3})+|\d+)\s*\/\s*person(?:\s*·.*)?$/i);
  const amount = match && Number(match[1].replaceAll(',', ''));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

export const formatLkr = amount => 'LKR ' + amount.toLocaleString('en-US');

export function workshopOffers(packages, url) {
  return packages.filter(pkg => pkg.name && pricePerPerson(pkg)).map(pkg => ({
    '@type': 'Offer',
    name: pkg.name,
    url,
    price: pricePerPerson(pkg),
    priceCurrency: 'LKR',
    itemOffered: {
      '@type': 'Service',
      name: pkg.name,
      serviceType: 'Private ring-making workshop in Negombo',
      description: pkg.summary || pkg.fullDescription,
      provider: { '@id': new URL('/#studio', url).href }
    }
  }));
}
