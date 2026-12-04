import site from '../../site.config.json' with { type: 'json' };
import regions from './regions.json' with { type: 'json' };
import categories from './categories.json' with { type: 'json' };
import media from './media.json' with { type: 'json' };
import listings from './listings.json' with { type: 'json' };

const crops = ['center', 'top', 'right', 'left', 'bottom'];
const contactKeys = new Set(['phone', 'email', 'telegram', 'max']);

export function createModel({ regionData = regions, listingData = listings } = {}) {
  const active = regionData.filter((region) => region.status === 'active');
  const production = new URL(site.productionUrl);
  const routes = {
    home: '', cities: 'goroda/', catalog: 'nedvizhimost/', services: 'uslugi/', contacts: 'kontakty/',
    city: (region) => `goroda/${region.id}/`,
    category: (category, region) => region
      ? `goroda/${region.id}/${category.id}/`
      : `nedvizhimost/${category.id}/`
  };

  function assertId(id, set, label) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || set.has(id)) {
      throw new Error(`Invalid or duplicated ${label}: ${id}`);
    }
    set.add(id);
  }

  function assertImage(key) {
    if (!Object.hasOwn(media, key)) throw new Error(`Unknown image key: ${key}`);
  }

  function validateContacts(contacts) {
    for (const [key, value] of Object.entries(contacts)) {
      if (!contactKeys.has(key) || typeof value !== 'string' || !value.trim()) {
        throw new Error(`Invalid contact field: ${key}`);
      }
      if (key === 'phone' && !/^\+7(?:[ ()-]*\d){10}$/.test(value)) throw new Error('Invalid phone');
      if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error('Invalid email');
      if (key === 'telegram' || key === 'max') {
        const url = new URL(value);
        const host = key === 'max' ? 'max.ru' : 't.me';
        if (url.protocol !== 'https:' || url.host !== host || url.pathname === '/') {
          throw new Error(`Invalid ${key} URL`);
        }
      }
    }
  }

  const regionIds = new Set();
  for (const region of regionData) {
    assertId(region.id, regionIds, 'region');
    if (!['active', 'planned'].includes(region.status)) throw new Error(`Invalid status: ${region.id}`);
    if (region.status === 'planned') continue;
    if (!region.name || !region.locative || !region.office?.name || !region.office?.address) {
      throw new Error(`Missing confirmed region data: ${region.id}`);
    }
    assertImage(region.cover);
    validateContacts(region.office.contacts ?? {});
    for (const person of region.team ?? []) {
      if (!person.name || !person.role) throw new Error(`Incomplete person in ${region.id}`);
      if (person.image) assertImage(person.image);
    }
  }
  for (const key of Object.values(site.media)) assertImage(key);

  const categoryIds = new Set();
  const demos = new Map(categories.map((category) => {
    assertId(category.id, categoryIds, 'category');
    assertImage(category.cover);
    if (!category.images.length) throw new Error(`Missing images for ${category.id}`);
    category.images.forEach(assertImage);
    const cards = Array.from({ length: 20 }, (_, index) => {
      const image = category.images[index % category.images.length];
      return {
        id: `${category.id}-demo-${index + 1}`,
        kind: 'demo',
        categoryId: category.id,
        title: media[image].alt,
        image,
        crop: crops[Math.floor(index / category.images.length) % crops.length]
      };
    });
    return [category.id, cards];
  }));

  const real = listingData.filter((listing) => listing.verified === true);
  const realIds = new Set();
  for (const listing of real) {
    assertId(listing.id, realIds, 'listing');
    if (!active.some((region) => region.id === listing.regionId) || !categoryIds.has(listing.categoryId)
        || !listing.title || !listing.source) throw new Error(`Incomplete verified listing: ${listing.id}`);
    if (listing.priceRub != null && (!Number.isSafeInteger(listing.priceRub) || listing.priceRub <= 0)) {
      throw new Error(`Invalid price: ${listing.id}`);
    }
    assertImage(listing.image);
  }

  function cards(category, region) {
    const current = real.filter((listing) => listing.categoryId === category.id
      && (!region || listing.regionId === region.id));
    if (current.length) return current.map((item) => ({ ...item, kind: 'listing' }));
    const examples = demos.get(category.id);
    const offset = region ? active.indexOf(region) * 3 : 0;
    const start = offset % examples.length;
    return [...examples.slice(start), ...examples.slice(0, start)];
  }

  const href = (route) => route.startsWith('#') ? route : `${production.pathname}${route}`;
  return { site, production, regions: active, categories, media, routes, href, cards, demos };
}
