import {
  categoryGrid, crumbs, esc, link, officeCard, photo, regionLinks, sectionHeading, showcase, teamSection
} from '../components/ui.mjs';

const services = [
  { title: 'Покупка недвижимости', copy: 'Определите, что важно для переезда. Обсудите с офисом бюджет, формат жилья и подходящие районы.' },
  { title: 'Продажа объекта', copy: 'Обсудите оценку, подготовку объявления, показы и порядок оформления сделки.' },
  { title: 'Аренда', copy: 'Сформулируйте условия аренды и вопросы к договору. Сверьте детали в офисе вашего города.' },
  { title: 'Сопровождение сделки', copy: 'Уточните, какие документы понадобятся, как организовать расчёты и когда передаются ключи.' }
];

function cityCount(number) {
  const format = { one: 'город', few: 'города', many: 'городов', other: 'города' };
  return `${number} ${format[new Intl.PluralRules('ru').select(number)]}`;
}

function previewCards(model, region) {
  return model.categories.flatMap((category, index) => model.cards(category, region).slice(0, index < 4 ? 2 : 1));
}

function serviceCards() {
  return `<div class="service-list">${services.map(({ title, copy }) => `<article><h3>${esc(title)}</h3><p>${esc(copy)}</p></article>`).join('')}</div>`;
}

function categorySection(model, region) {
  return `<section class="frame section" id="categories">
    ${sectionHeading('Каталог', 'Что вы ищете?', 'Выберите категорию, чтобы открыть подборку и посмотреть примеры.')}
    ${categoryGrid(model, region)}
  </section>`;
}

function previewSection(model, region) {
  const cards = previewCards(model, region);
  const description = cards.every(({ kind }) => kind === 'demo')
    ? 'Фотографии помогают представить разные форматы недвижимости. Это демонстрационные примеры.'
    : 'В подборке могут быть объявления и демонстрационные примеры. У примеров есть отдельная пометка.';
  return `<section class="showcase-section" id="showcase"><div class="frame section">
    ${sectionHeading('Подборка', 'Недвижимость в деталях', description)}
    ${showcase(model, cards, { filter: true })}
    ${link(model, region ? '#categories' : model.routes.catalog, 'Смотреть все категории', 'button button-outline')}
  </div></section>`;
}

function serviceSection(model, region) {
  const mainAction = region
    ? link(model, `${model.routes.city(region)}#office`, 'Адрес местного офиса')
    : link(model, model.routes.services, 'Подробнее об услугах');
  return `<section class="frame section services-section" id="services">
    ${sectionHeading('Услуги', 'На каждом этапе сделки')}
    ${serviceCards()}
    ${mainAction}
  </section>`;
}

function ownerSection(model, region) {
  return `<section class="frame section owner-section" id="owners">
    <div class="owner-copy"><p class="eyebrow">Собственникам</p>
      <h2>Планируете продать недвижимость?</h2>
      <p>Возьмите в офис сведения об объекте, фотографии и документы, если они у вас под рукой. На встрече можно обсудить оценку, показы и подготовку к продаже.</p>
      ${link(model, region ? `${model.routes.city(region)}#office` : model.routes.contacts, 'Выбрать офис', 'button button-light')}
    </div>
    ${photo(model, model.site.media.owners, { sizes: '(max-width: 760px) 90vw, 48vw' })}
  </section>`;
}

function officesSection(model) {
  return `<section class="frame section" id="offices">
    ${sectionHeading('Контакты', 'Наши офисы', 'Выберите город и откройте маршрут до офиса.')}
    <div class="office-grid">${model.regions.map((region) => officeCard(model, region, { cityLink: true })).join('')}</div>
  </section>`;
}

function pageHero(model, { trail, label, title, copy, image, action = '' }) {
  return `<section class="frame subhero">
    ${crumbs(model, trail)}
    <div class="subhero-grid${image ? '' : ' subhero-text-only'}">
      <div class="subhero-copy"><p class="eyebrow">${esc(label)}</p><h1>${esc(title)}</h1><p class="lede">${esc(copy)}</p>${action}</div>
      ${image ? `<figure class="subhero-photo">${photo(model, image, { priority: true, sizes: '(max-width: 760px) 92vw, 48vw' })}<figcaption>Иллюстрация</figcaption></figure>` : ''}
    </div>
  </section>`;
}

function home(model) {
  const { routes, site, regions } = model;
  const image = site.media.hero;
  return {
    route: routes.home, title: 'Домиан — агентство недвижимости на юге', image,
    description: 'Агентство недвижимости Домиан. Выберите город, познакомьтесь с категориями недвижимости и найдите адрес ближайшего офиса.',
    body: `<section class="frame hero"><div class="hero-copy">
      <p class="eyebrow">Агентство недвижимости</p>
      <h1>Найдите своё<br class="wide-break"> место <em>на юге</em></h1>
      <p class="lede">Квартиры, дома и участки. Помогаем с покупкой, продажей и арендой недвижимости.</p>
      <div class="hero-actions">${link(model, '#cities', 'Выбрать город', 'button button-primary')}${link(model, routes.catalog, 'Смотреть категории', 'text-link')}</div>
    </div>
    <figure class="hero-image">
      ${photo(model, image, { sizes: '(max-width: 760px) 100vw, (max-width: 1460px) 55vw, 760px', priority: true })}
      <figcaption>Архитектурная иллюстрация</figcaption>
    </figure></section>
    <section class="network" id="cities"><div class="frame">
      <div class="network-header"><div><p class="eyebrow">География Домиан</p><h2>${cityCount(regions.length)} на выбор</h2></div>
        ${link(model, routes.cities, 'Все города сети')}</div>
      ${regionLinks(model)}
    </div></section>
    ${categorySection(model)}
    ${previewSection(model)}
    ${serviceSection(model)}
    ${regions.filter((region) => region.team?.length).map((region) => teamSection(model, region)).join('')}
    ${ownerSection(model)}
    ${officesSection(model)}`
  };
}

function cityIndex(model) {
  const { routes, regions } = model;
  return {
    route: routes.cities, section: 'cities', title: 'Города сети Домиан — офисы и витрины',
    description: 'Города, в которых работает Домиан. Откройте местную витрину недвижимости, услуги и адрес офиса.',
    body: `${pageHero(model, { trail: [[null, 'Города']], label: 'География Домиан', title: 'Города сети',
      copy: 'Выберите город и перейдите к местной витрине недвижимости и адресу офиса.' })}
      <section class="frame section section-compact">
      <h2 class="sr-only">Города и адреса</h2>
      <div class="cities-grid">${regions.map((region) => `<article class="city-card">
        <a href="${model.href(routes.city(region))}">${photo(model, region.cover, { decorative: true })}
        <div><h3>${esc(region.name)}</h3><p>${esc(region.office.address)}</p><span class="text-link">Открыть город</span></div></a></article>`).join('')}</div>
    </section>`
  };
}

function city(model, region) {
  const { routes } = model;
  return {
    route: routes.city(region), section: 'cities', title: `Недвижимость в ${region.locative} — Домиан`, image: region.cover,
    description: `Офис Домиан в ${region.locative}: ${region.office.address}. Категории недвижимости, местная витрина и услуги.`,
    body: `${pageHero(model, { trail: [[routes.cities, 'Города'], [null, region.name]],
      label: 'Города Домиан', title: region.name, image: region.cover,
      copy: `Недвижимость и услуги агентства Домиан в ${region.locative}.`,
      action: `<div class="hero-actions">${link(model, '#categories', 'Смотреть категории', 'button button-primary')}${link(model, '#office', 'Адрес офиса')}</div>` })}
    ${categorySection(model, region)}
    ${previewSection(model, region)}
    ${serviceSection(model, region)}
    ${teamSection(model, region)}
    ${ownerSection(model, region)}
    <section class="frame section" id="office">
      ${sectionHeading('Контакты', `Офис в ${region.locative}`)}
      ${officeCard(model, region)}
    </section>
    <section class="network"><div class="frame">
      <h2>Города сети</h2>${regionLinks(model)}
    </div></section>`
  };
}

function catalog(model) {
  const { routes } = model;
  return {
    route: routes.catalog, section: 'catalog', title: 'Категории недвижимости — Домиан',
    description: 'Восемь категорий недвижимости: квартиры, дома, участки, новостройки, коммерция, аренда, комнаты, гаражи и парковки.',
    body: `${pageHero(model, { trail: [[null, 'Недвижимость']], label: 'Витрина Домиан', title: 'Недвижимость',
      copy: 'Откройте одну из восьми категорий и посмотрите, как могут выглядеть разные форматы недвижимости.' })}
      <section class="frame section section-compact"><h2 class="sr-only">Категории каталога</h2>${categoryGrid(model)}</section>
      <section class="network"><div class="frame"><h2>Витрины по городам</h2>${regionLinks(model)}</div></section>`
  };
}

function categoryPage(model, category, region) {
  const { routes } = model;
  const cards = model.cards(category, region);
  const route = routes.category(category, region);
  const title = region ? `${category.name} в ${region.locative}` : category.name;
  const trail = region
    ? [[routes.cities, 'Города'], [routes.city(region), region.name], [null, category.name]]
    : [[routes.catalog, 'Недвижимость'], [null, category.name]];
  const options = [['Все города', routes.category(category)], ...model.regions.map((city) => [city.name, routes.category(category, city)])];
  return {
    route, section: region ? 'cities' : 'catalog', title: `${title} — витрина Домиан`, image: category.cover,
    description: `${title}. ${category.description} Подборка и адреса офисов Домиан.`,
    body: `${pageHero(model, { trail, label: region ? region.name : 'Витрина Домиан', title,
      copy: category.description, image: category.cover,
      action: link(model, '#selection', 'Смотреть подборку', 'button button-primary') })}
    <section class="frame section category-selector" aria-label="Выбор города">
      <p class="eyebrow">Город</p><nav class="chips" aria-label="Витрина по городам">
      ${options.map(([label, path]) => `<a href="${model.href(path)}"${path === route ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('')}</nav>
    </section>
    <section id="selection" class="frame section section-compact">
      ${sectionHeading('Витрина', cards[0].kind === 'demo' ? 'Демонстрационная подборка' : 'Объекты',
        cards[0].kind === 'demo' ? 'Фотографии показывают разные форматы. У примеров нет условий покупки, аренды или адресов.' : '')}
      ${showcase(model, cards, { id: 'selection-items' })}
    </section>
    <section class="frame section related-categories">
      ${sectionHeading('Каталог', 'Другие категории')}
      <nav class="chips" aria-label="Другие категории">
        ${model.categories.filter((cat) => cat !== category).map((cat) => link(model, routes.category(cat, region), cat.name, '')).join('')}
      </nav>
      ${link(model, region ? `${routes.city(region)}#office` : routes.contacts, 'Адреса офисов', 'button button-outline')}
    </section>`
  };
}

function servicesPage(model) {
  const { routes, site } = model;
  return {
    route: routes.services, section: 'services', title: 'Услуги агентства недвижимости — Домиан', image: site.media.services,
    description: 'Покупка, продажа, аренда и сопровождение сделок с недвижимостью. Узнайте, с чем можно обратиться в офис Домиан.',
    body: `${pageHero(model, { trail: [[null, 'Услуги']], label: 'Агентство недвижимости', title: 'Услуги Домиан',
      copy: 'Покупка, продажа, аренда и сопровождение сделки.', image: site.media.services,
      action: link(model, routes.contacts, 'Выбрать офис', 'button button-primary') })}
      <section class="frame section">
        ${sectionHeading('Консультация', 'Что обсудить в офисе')}
        ${serviceCards()}
      </section>
      ${ownerSection(model)}`
  };
}

function contacts(model) {
  const { routes } = model;
  return {
    route: routes.contacts, section: 'contacts', title: 'Адреса офисов и контакты — Домиан',
    description: `Адреса офисов Домиан. ${model.regions.map(({ name }) => name).join(' · ')}. Маршруты на карте и ссылки на витрины.`,
    body: `${pageHero(model, { trail: [[null, 'Контакты']], label: 'Офисы сети', title: 'Найти офис',
      copy: 'Выберите свой город и посмотрите адрес и маршрут до офиса Домиан.' })}
      ${officesSection(model)}`
  };
}

export function pages(model) {
  return [
    home(model), cityIndex(model), catalog(model), servicesPage(model), contacts(model),
    ...model.categories.map((category) => categoryPage(model, category)),
    ...model.regions.flatMap((region) => [
      city(model, region), ...model.categories.map((category) => categoryPage(model, category, region))
    ]),
    {
      route: '404.html', notFound: true, title: 'Страница не найдена — Домиан',
      description: 'Вернитесь на главную, чтобы выбрать город или открыть каталог недвижимости.',
      body: `<section class="frame section missing-page"><h1>Страница не найдена</h1>
        <p>Проверьте адрес или вернитесь к разделам сайта.</p>
        ${link(model, '', 'На главную', 'button button-primary')}</section>`
    }
  ];
}
