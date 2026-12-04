import { brand, esc, link } from '../components/ui.mjs';

export function renderPage(model, page) {
  const { site, routes } = model;
  const { route, title, description, body, section, image, notFound } = page;
  const canonical = new URL(route, model.production).href;
  const ogImage = model.media[image ?? site.media.hero].sources.at(-1);
  const absoluteImage = new URL(ogImage.src, model.production).href;
  const nav = [
    [routes.cities, 'Города', 'cities'], [routes.catalog, 'Недвижимость', 'catalog'],
    [routes.services, 'Услуги', 'services'], [routes.contacts, 'Контакты', 'contacts']
  ];
  const schema = route === '' ? {
    '@context': 'https://schema.org', '@type': 'WebSite', name: site.brand, url: canonical, inLanguage: 'ru-RU'
  } : null;
  const mainNavigation = nav.map(([path, label, key]) => `<a href="${model.href(path)}"${section === key ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#F4F2ED">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="${site.indexable && !notFound ? 'index,follow' : 'noindex,follow'}">
  ${notFound ? '' : `<link rel="canonical" href="${canonical}">`}
  <meta property="og:type" content="website">
  <meta property="og:locale" content="ru_RU">
  <meta property="og:site_name" content="${esc(site.brand)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${absoluteImage}">
  <meta property="og:image:alt" content="${esc(model.media[image ?? site.media.hero].alt)}">
  <link rel="icon" href="${model.href('assets/brand/favicon.svg')}" type="image/svg+xml">
  <link rel="stylesheet" href="${model.asset('assets/css/site.css')}">
  <script type="module" src="${model.asset('assets/js/site.js')}"></script>
  ${schema ? `<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>` : ''}
</head>
<body>
  <a class="skip" href="#main">К содержанию</a>
  <header class="site-header"><div class="frame header-inner">
    <div class="masthead-signature">${brand(model)}<span class="division">Агентство недвижимости</span></div>
    <button class="menu-button" type="button" aria-controls="primary-nav" aria-expanded="false" hidden><span>Меню</span><i aria-hidden="true"></i></button>
    <nav id="primary-nav" class="primary-nav" aria-label="Главное меню">${mainNavigation}</nav>
    ${link(model, routes.contacts, 'Найти офис', 'button button-outline header-action')}
  </div></header>
  <main id="main">${body}</main>
  <footer class="footer"><div class="frame">
    <div class="footer-body">
      <div class="footer-brand">${brand(model)}<p>Агентство недвижимости</p></div>
      <nav aria-label="Разделы сайта"><p>Клиентам</p>${nav.map(([path, label]) => link(model, path, label, '')).join('')}</nav>
      <nav aria-label="Города сети"><p>Наши города</p>${model.regions.map((region) => link(model, routes.city(region), region.name, '')).join('')}</nav>
      <div class="footer-contact"><p>Связаться с офисом</p>${link(model, routes.contacts, 'Адреса и маршруты', 'button button-outline')}</div>
    </div>
    <div class="footer-bottom"><span>© ${esc(site.brand)}</span><span>Фотографии витрины используются как иллюстрации.</span></div>
  </div></footer>
</body></html>`;
}
