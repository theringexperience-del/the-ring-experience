import assert from 'node:assert/strict';
import { pricePerPerson, formatLkr } from '../src/content/workshopPackages.js';
import { DESIGN_STUDIO_URL, isStudioLink, pageLink } from '../src/utils/pageLinks.js';
import { readFile } from 'node:fs/promises';
import workshopDesigns from '../src/content/studio-catalog.json' with { type: 'json' };

const dist = new URL('../dist/', import.meta.url);
const { SITE_APPEARANCE_QUERY: { contactLinks }, JOURNAL_POSTS_QUERY: journalPosts, OFFERS_PAGE_QUERY: { packages } } = JSON.parse(await readFile(new URL('cms-snapshot.json', dist), 'utf8'));
const sitemap = await readFile(new URL('sitemap.xml', dist), 'utf8');
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
assert.equal(new Set(locations).size, locations.length, 'Sitemap must not repeat URLs');
const seenTitles = new Map();
for (const location of locations) {
  const { pathname } = new URL(location);
  const file = new URL(pathname === '/' ? 'index.html' : `.${pathname}index.html`, dist);
  const html = await readFile(file, 'utf8');
  for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
    assert.ok(!href.includes('ring-studio-720.pages.dev'), 'Never link to the staff host');
    if (isStudioLink(href) && !href.startsWith('/studio/?') && !href.startsWith('/studio/#')) {
      assert.equal(href, DESIGN_STUDIO_URL, `${pathname} must open the public Design Studio directly`);
    }
  }
  const pageTitle = html.match(/<title[^>]*>([^<]+)<\/title>/)?.[1] ?? '';
  assert.ok(!seenTitles.has(pageTitle), `${pathname} repeats the SEO title of ${seenTitles.get(pageTitle)}`);
  seenTitles.set(pageTitle, pathname);
  assert.ok(pageTitle.length > 0 && pageTitle.length <= 60, `${pathname} title must be descriptive and no longer than 60 characters (got ${pageTitle.length})`);
  if (['/gallery/', '/gemstones/', '/furnace/'].includes(pathname)) {
    const headingLevels = [...html.matchAll(/<h([1-6])(?:\s|>)/g)].map(match => Number(match[1]));
    assert.ok(!headingLevels.some((level, index) => index > 0 && level > headingLevels[index - 1] + 1), `${pathname} must not skip heading levels`);
  }
  assert.ok(!html.includes('/src/assets/'), `${pathname} must use built asset URLs`);
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `${pathname} needs one initial H1`);
  assert.equal((html.match(/rel="canonical"/g) || []).length, 1, `${pathname} needs one canonical`);
  assert.ok(html.includes(`href="${location}"`), `${pathname} canonical should match sitemap`);
  assert.ok(/<meta[^>]*name="description" content="[^"]+"/.test(html), `${pathname} needs a description`);
  for (const match of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)) JSON.parse(match[1]);
}
assert.equal(pageLink('/bookexperience?package=Silver#request'), '/bookexperience/?package=Silver#request');
for (const href of ['/#theExperience', '#plan', '/journal/', '/sitemap.xml', 'https://example.com/path', '//example.org']) {
  assert.equal(pageLink(href), href);
}
for (const tag of ['Quote on request', 'LKR 30,000 per couple', 'LKR 10,000–15,000 / person']) {
  assert.equal(pricePerPerson({ tag }), null);
}
assert.equal(pricePerPerson({ tag: 'LKR 15,999 / person · Our flagship' }), 15999);
const missing = await readFile(new URL('404.html', dist), 'utf8');
assert.ok(missing.includes('name="robots" content="noindex, follow"'), 'Missing pages must be noindex');
assert.ok(missing.includes('Explore ring-making workshops'), '404 must help visitors find real pages');
const home = await readFile(new URL('index.html', dist), 'utf8');
const homeTitle=home.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
assert.equal(homeTitle, 'Make your own ring in Negombo.');
assert.ok(home.includes('Negombo · Sri Lanka'));
// Google must be able to discover important workshop pages through real HTML links, not only the sitemap.
for (const path of ['/ring-making-guide/', '/gemstones/', DESIGN_STUDIO_URL, '/design-a-ring/', '/custom-jewellery-sri-lanka/', '/faq/', '/gallery/']) {
  assert.ok(home.includes(`href="${path}"`), `Homepage must link to ${path} in its static HTML`);
}
const hero = home.match(/<section id="hero"[^>]*>([\s\S]*?)<\/section>/)?.[1] || '';
const actions = Array.from(hero.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g),
  ([, href, content]) => [href, content.replace(/<[^>]*>/g, '').trim()]);
assert.deepEqual(actions, [
  [DESIGN_STUDIO_URL, 'Design a ring'],
  ['/bookexperience/', 'Book a workshop'],
  [home.includes('id="packages"') ? '/#packages' : '/ouroffers/', 'See packages'],
]);
assert.doesNotMatch(home, /Advanced Designer|href="\/studio\/designer(?:[?#"])/i, 'Keep Advanced Designer inside Design Studio');
const studioHome = await readFile(new URL('studio/index.html', dist), 'utf8');
assert.match(studioHome, /<button[^>]*data-action="advanced"[^>]*>[^]*?Advanced Designer<\/button>/, 'Keep Advanced Designer on the Studio home screen');
assert.equal([...hero.matchAll(/<img\b/g)].length, 3, 'Keep all three workshop photos in the homepage carousel');
assert.ok(hero.includes('guests-take-rings-home.webp'));
// A working hero can mask a missing set of ring images further down the page.
if (home.includes('id="packages"')) {
  const preview = home.match(/<section id="packages"[^>]*>([\s\S]*?)<\/section>/)?.[1] || '';
  const cards = [...preview.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)].map(match => match[1]);
  for (const pkg of packages.filter(pkg => pkg.isVisible !== false)) {
    const ring = workshopDesigns.find(item => item.package === pkg.key);
    if (!ring) continue;
    const target = `/ouroffers/?tier=${pkg.key}`;
    const card = cards.find(markup => markup.includes(`href="${target}"`));
    const imageLink = [...(card || '').matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)]
      .find(([, attrs, content]) => attrs.includes(`href="${target}"`) && content.includes(`src="${ring.image}"`));
    assert.ok(imageLink && /<img\b[^>]*\balt="[^"]+"/.test(imageLink[2]), `Missing linked ${pkg.key} ring preview`);
    assert.ok(card.includes('href="/bookexperience/?package='), `Missing booking link for ${pkg.key}`);
  }
}
if (packages.some(p => p.key === 'essential' && p.isVisible !== false)) {
  for (const html of [home, await readFile(new URL('gallery/index.html', dist), 'utf8')]) {
    const pair = html.match(/<section id="finished-rings"[^>]*>([\s\S]*?)<\/section>/)?.[1] || '';
    assert.match(pair, /Workshop photo/);
    assert.match(pair, /3D inspiration/);
    assert.match(pair, /Make this ring/);
    const model = pair.match(/href="\/studio\/client\?id=([\w-]+)"/)?.[1];
    assert.ok(model && pair.includes('design=' + model), 'The booking and editor must open the pictured design');
  }
}
for(const source of ['sawing-silver-ring-negombo.jpeg','negombo-ring-making-bench.webp','shaping-a-band-negombo.jpeg']){
  assert.ok(home.includes('<img src="/uploads/'+source+'"') && !hero.includes(source), 'Show supplied workbench images below the original carousel');
}
for (const network of ['Instagram', 'TikTok']) {
  const profile = contactLinks[network.toLowerCase() + 'Url'];
  const link = [...home.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)]
    .find(([, attrs]) => attrs.includes(`href="${profile?.replaceAll('&', '&amp;')}"`));
  assert.ok(link, `The homepage needs a direct ${network} profile link`);
  assert.ok(link[1].includes(`aria-label="${network}`) && link[2].includes('<svg'), 'Social icons need an accessible name');
  assert.match(link[1], /target="_blank"/);
  assert.match(link[1], /rel="[^"]*noopener/);
}
assert.ok(home.includes('href="/bookexperience/"'), 'Keep workshop bookings accessible from home');
const redirects = (await readFile(new URL('_redirects', dist), 'utf8')).split(/\r?\n/);
for (const path of ['/design-your-ring', '/ring-sketch-prompt']) {
  assert.ok(!locations.some(url => new URL(url).pathname === path + '/'));
  for (const suffix of ['', '/']) assert.ok(redirects.includes(`${path}${suffix} ${DESIGN_STUDIO_URL} 302`));
  assert.ok(isStudioLink(path + '/?from=old#idea'));
}
const offersPage = await readFile(new URL('ouroffers/index.html', dist), 'utf8');
assert.ok(offersPage.includes('Make your own ring in Negombo, Sri Lanka'), 'Offers page must expose location-specific workshop text');
assert.ok(offersPage.includes('href="/ring-making-guide/"'), 'Offers page must link to the beginner guide');
for (const pathname of ['/ring-making-guide', '/things-to-do-in-negombo', '/bookexperience']) {
  assert.ok(locations.some(location => new URL(location).pathname === `${pathname}/`), pathname + ' must appear in the sitemap');
}
const journalPage = await readFile(new URL('journal/index.html', dist), 'utf8');
assert.match(journalPage, /href="\/ring-making-guide\/"[^>]*>How to Make a Sterling Silver Ring: 8 Steps at Our Negombo Studio/, 'Journal must list the illustrated guide under its published title');
assert.match(journalPage, /<img[^>]+src="\/ring-guide\/hammer-mandrel\.webp"[^>]+alt="[^"]+"/, 'Journal guide card needs its studio cover and alt text');
const ringGuide = await readFile(new URL('ring-making-guide/index.html', dist), 'utf8');
for (const [sectionId, expectedEntries] of [['silver-ring-steps', 8], ['ring-making-questions', 7]]) {
  const section = ringGuide.match(new RegExp('<section[^>]+id="' + sectionId + '"[^>]*>([\\s\\S]*?)</section>'))?.[1];
  assert.ok(section, `Ring guide must expose ${sectionId} before JavaScript`);
  assert.equal((section.match(/<h3[\s>]/g) || []).length, expectedEntries, `Unexpected entry count in ${sectionId}`);
  assert.ok(ringGuide.includes(`href="#${sectionId}"`), `Ring guide needs a jump link to ${sectionId}`);
}
assert.ok(ringGuide.includes(`href="${DESIGN_STUDIO_URL}"`), 'Ring guide must link to Design Studio');
for (const path of ['/ouroffers', '/journal/buying-ceylon-sapphire-sri-lanka', '/custom-jewellery-sri-lanka']) {
  assert.ok(ringGuide.includes(`href="${path}/"`), `Ring guide must link to ${path}`);
}
assert.match(ringGuide, /finish your ring and take it home at the end of your workshop/, 'Guide introduction must state same-visit take-home');
assert.match(ringGuide, /finish your ring during the workshop and take it home/, 'Guide FAQ must agree with the workshop take-home promise');
assert.doesNotMatch(ringGuide, /later collection/, 'Guide must not imply later collection for this workshop');
for (const name of ['hammer-mandrel', 'textured-band-at-bench', 'polished-band', 'torch-at-bench', 'makers-with-rings']) {
  assert.match(ringGuide, new RegExp('<img[^>]+src="/ring-guide/' + name + '\\.webp"[^>]+alt="[^"]+"'), `Guide must prerender ${name} with alt text`);
  const bytes = await readFile(new URL(`ring-guide/${name}.webp`, dist));
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', `${name} must deploy as a WebP asset`);
}
const faq = await readFile(new URL('faq/index.html', dist), 'utf8');
assert.ok(faq.includes('wedding rings or marriage bands'), 'Wedding questions need to exist before JavaScript');
assert.ok(faq.includes('63/1 Porutota Road'), 'Visit answers need the studio address');
const offers = await readFile(new URL('ouroffers/index.html', dist), 'utf8');
assert.ok(offers.includes('The Essential') && offers.includes('Signature Gem Discovery') && offers.includes('The Ceremony'), 'All current workshop options must be readable');
const schema = html => Array.from(html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs), item => JSON.parse(item[1]));
assert.ok(schema(home).some(node => node['@type'] === 'WebSite'));
// Public search results should lead to an informative page, never an
// individual design, booking or a client-side editor URL with a draft.
const designGuide = await readFile(new URL('design-a-ring/index.html', dist), 'utf8');
const commission = await readFile(new URL('custom-jewellery-sri-lanka/index.html', dist), 'utf8');
for (const [slug, html, type] of [
  ['design-a-ring', designGuide, 'WebApplication'],
  ['custom-jewellery-sri-lanka', commission, 'Service']
]) {
  const url = 'https://www.theringexperience.lk/' + slug + '/';
  assert.ok(locations.includes(url));
  const entry = schema(html).find(node => node['@type'] === 'WebPage');
  assert.equal(entry?.url, url);
  assert.equal(entry?.mainEntity?.['@type'], type);
  assert.equal(entry?.publisher?.['@id'], 'https://www.theringexperience.lk/#studio');
  assert.match(html, /name="robots" content="index, follow/);
  assert.ok(html.includes('href="/studio/"'));
}
for (const key of ['reference', 'draw', 'ideas']) {
  assert.ok(designGuide.includes('href="/studio/client?' + key + '=1"'));
}
assert.ok(commission.includes('id="enquire"') && commission.includes('Ask about delivery'));
assert.ok(commission.includes('delivery enquiries within Sri Lanka and overseas'));
assert.ok(!locations.some(location => new URL(location).pathname.startsWith('/studio/')));
const priced = packages.filter(pkg => pkg.name && pricePerPerson(pkg));
const catalogue = schema(offers).find(node => node['@type'] === 'OfferCatalog');
assert.deepEqual((catalogue?.itemListElement ?? []).map(offer => [offer.name, offer.price, offer.priceCurrency]), priced.map(pkg => [pkg.name, pricePerPerson(pkg), 'LKR']));
for (const [slug, makers] of [['sri-lankan-jewellery-making-experience', 1], ['make-your-own-wedding-rings-sri-lanka', 2]]) {
  const path = '/journal/' + slug + '/';
  assert.ok(home.includes(`href="${path}"`), 'Homepage must link to ' + path);
  const article = await readFile(new URL('.' + path + 'index.html', dist), 'utf8');
  assert.ok(schema(article).some(node => node['@type'] === 'BreadcrumbList' && node.itemListElement.at(-1).item.endsWith(path)));
  const body = article.split('<body>')[1];
  if (packages.length) {
    assert.ok(body.includes('id="class-prices"'));
    assert.ok(body.includes('href="/ouroffers/"') && body.includes('href="/bookexperience/"'));
  }
  for (const pkg of priced) assert.ok(body.includes(formatLkr(makers * pricePerPerson(pkg))), 'Workshop price missing on ' + path);
}
const guide = await readFile(new URL('things-to-do-in-negombo/index.html', dist), 'utf8');
for (const id of ['half-day', 'plan']) assert.ok(guide.includes(`id="${id}"`), 'Missing itinerary ' + id);
const feed = await readFile(new URL('journal/feed.xml', dist), 'utf8');
assert.equal((feed.match(/<item>/g) || []).length, journalPosts.length, 'Feed should include every journal article');
for (const post of journalPosts) {
  assert.ok(post.sections.length && post.description && post.published, `${post.slug} must be complete`);
  for (const related of post.related || []) assert.ok(journalPosts.some(candidate => candidate.slug === related), `${post.slug} has a broken related article`);
}
console.log(`SEO checks passed: ${locations.length} pages, ${journalPosts.length} articles, canonical URLs, JSON-LD and journal feed.`);
