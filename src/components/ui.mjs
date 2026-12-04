const textEscapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value).replace(/[&<>"']/g, (char) => textEscapes[char]);
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });

export function photo(model, key, {
  sizes = '(max-width: 640px) 90vw, (max-width: 960px) 45vw, 32vw',
  priority = false, decorative = false, crop = 'center'
} = {}) {
  const { sources, alt } = model.media[key];
  const baseline = sources.find((source) => source.width >= 640) ?? sources.at(-1);
  const srcset = sources.map(({ src, width }) => `${model.href(src)} ${width}w`).join(', ');
  return `<img class="photo crop-${esc(crop)}" src="${model.href(baseline.src)}" srcset="${srcset}" sizes="${esc(sizes)}" width="${baseline.width}" height="${baseline.height}" alt="${decorative ? '' : esc(alt)}" loading="${priority ? 'eager' : 'lazy'}" decoding="async"${priority ? ' fetchpriority="high"' : ''}>`;
}

export function link(model, route, label, style = 'text-link') {
  return `<a class="${style}" href="${model.href(route)}">${esc(label)}</a>`;
}

export function brand(model) {
  return `<a class="brand" href="${model.href('')}" aria-label="Домиан · главная"><img class="brand-image" src="${model.href('assets/brand/domian-d.svg')}" width="34" height="36" alt=""><span>Домиан</span></a>`;
}

export function pin() {
  return '<span class="pin" aria-hidden="true"></span>';
}

export function sectionHeading(label, title, copy = '') {
  return `<div class="section-heading"><div><p class="eyebrow">${esc(label)}</p><h2>${esc(title)}</h2></div>${copy ? `<p class="section-intro">${esc(copy)}</p>` : ''}</div>`;
}

export function crumbs(model, links) {
  return `<nav class="crumbs" aria-label="Путь к странице"><ol><li><a href="${model.href('')}">Главная</a></li>${links.map(([href, label]) => `<li>${href === null ? `<span aria-current="page">${esc(label)}</span>` : `<a href="${model.href(href)}">${esc(label)}</a>`}</li>`).join('')}</ol></nav>`;
}

export function officeCard(model, region, { cityLink = false } = {}) {
  const { office } = region;
  const details = office.contacts ?? {};
  const name = cityLink
    ? `<a href="${model.href(model.routes.city(region))}">${esc(region.name)}</a>`
    : esc(region.name);
  const mapUrl = `https://yandex.ru/maps/?text=${encodeURIComponent(`г. ${region.name}, ${office.address}`)}`;
  return `<article class="office-card" data-office="${esc(region.id)}">
    ${pin()}<div><h3>${name}</h3><p class="office-name">${esc(office.name)}</p><address>${esc(office.address)}</address>
    <div class="office-links">
      <a class="text-link" href="${mapUrl}" target="_blank" rel="noopener noreferrer">Открыть на карте<span class="sr-only"> (новая вкладка)</span></a>
      ${details.phone ? `<a href="tel:${esc(details.phone.replace(/[^+\d]/g, ''))}">${esc(details.phone)}</a>` : ''}
      ${details.email ? `<a href="mailto:${esc(details.email)}">${esc(details.email)}</a>` : ''}
      ${details.telegram ? `<a href="${esc(details.telegram)}">Telegram</a>` : ''}
      ${details.max ? `<a href="${esc(details.max)}">MAX</a>` : ''}
    </div></div></article>`;
}

export function card(model, item) {
  const category = model.categories.find(({ id }) => id === item.categoryId);
  const region = item.regionId && model.regions.find(({ id }) => id === item.regionId);
  const example = item.kind === 'demo';
  return `<article class="property-card" data-category="${category.id}" data-kind="${item.kind}" data-card="${esc(item.id)}">
    <div class="property-photo">${photo(model, item.image, { crop: item.crop })}</div>
    <div class="property-body">
      <p class="property-meta">${esc(category.name)}${region ? ` · ${esc(region.name)}` : ''}</p>
      <h3>${esc(item.title)}</h3>
      ${example ? '<p class="property-status">Демонстрационный пример</p>' : ''}
      ${!example && item.priceRub ? `<p class="property-price">${esc(rubles.format(item.priceRub))}</p>` : ''}
      ${!example && item.address ? `<p>${esc(item.address)}</p>` : ''}
      ${!example && item.description ? `<p>${esc(item.description)}</p>` : ''}
    </div></article>`;
}

export function showcase(model, items, { filter = false, id = 'showcase-items' } = {}) {
  return `<div class="showcase"${filter ? ' data-showcase' : ''}>
    ${filter ? `<div class="showcase-filter" hidden>
      <label for="${id}-filter">Показать</label>
      <select id="${id}-filter" aria-controls="${id}">
        <option value="all">Все категории</option>
        ${model.categories.filter((cat) => items.some((item) => item.categoryId === cat.id))
          .map((cat) => `<option value="${cat.id}">${esc(cat.name)}</option>`).join('')}
      </select>
      <span class="showcase-count" role="status"></span>
    </div>` : ''}
    <div class="property-grid" id="${id}">${items.map((item) => card(model, item)).join('')}</div>
  </div>`;
}

export function categoryGrid(model, region) {
  return `<div class="category-grid">${model.categories.map((cat) => `<a class="category-tile" href="${model.href(model.routes.category(cat, region))}">
    ${photo(model, cat.cover, { decorative: true, sizes: '(max-width: 640px) 45vw, (max-width: 960px) 45vw, 25vw' })}
    <h3>${esc(cat.name)}</h3></a>`).join('')}</div>`;
}

export function regionLinks(model) {
  return `<ul class="region-links">${model.regions.map((region) => `<li><a href="${model.href(model.routes.city(region))}">${pin()}<span>${esc(region.name)}</span></a></li>`).join('')}</ul>`;
}

export function teamSection(model, region) {
  const people = region.team ?? [];
  if (!people.length) return '';
  return `<section class="frame section">
    ${sectionHeading(region.name, 'Команда офиса')}
    <div class="property-grid">${people.map((person) => `<article class="person">
      ${person.image ? photo(model, person.image) : ''}<h3>${esc(person.name)}</h3><p>${esc(person.role)}</p>
    </article>`).join('')}</div></section>`;
}
