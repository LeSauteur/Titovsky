# Домиан · Титовский

Статический промосайт сети агентств недвижимости в пяти городах. Города используют общий набор категорий, собственные витрины и адреса офисов.

## Разработка

Нужны Node.js 22+ и Chromium для Playwright.

```sh
npm ci
npx playwright install chromium
npm run qa
npm run dev
```

Локальный сайт открывается по адресу `http://127.0.0.1:4178/Titovsky/`. `npm run build` создаёт `dist/`, который не хранится в Git. `npm run qa:static` собирает сайт и проверяет маршруты, SEO, медиа и данные. `npm run test:browser` запускает Chromium по собранному сайту при ширине окна 320, 360, 390, 430, 768, 1280 и 1440 px и сохраняет скриншоты в `artifacts/screenshots/local/`.

## Данные и конфигурация

- [Настройки сайта](site.config.json) задают production URL, базовый путь, отключённую индексацию и зарезервированные ID аналитики. Подключение аналитики потребует реализации загрузки и проверки счётчиков.
- [Города](src/data/regions.json), [категории](src/data/categories.json) и [реальные объекты](src/data/listings.json) хранятся отдельно. Генератор создаёт полный комплект страниц для каждой записи со статусом `active`.
- [Добавление города](docs/ADD_CITY.md) и [добавление реального объекта](docs/ADD_LISTING.md) описывают рабочие процедуры.
- [Реестр медиатеки](docs/MEDIA_SOURCES.md) хранит пути к источникам и SHA-256. [Недостающие сведения](docs/CONTENT_NEEDED.md) перечислены отдельно.

## Публикация

PR проверяет [Quality assurance](.github/workflows/qa.yml). Merge в `main` собирает и публикует `dist/` через [GitHub Pages](.github/workflows/pages.yml). Production использует базовый путь `/Titovsky/`.

Для браузерной проверки деплоя задайте `TITOVSKY_PUBLIC_URL` с завершающим слешем и `TITOVSKY_RELEASE` с SHA публикации. Затем выполните `npm run test:browser`. Скриншоты появятся в `artifacts/screenshots/production/`.

На первом релизе страницы отдают `noindex,follow`. Для индексации после наполнения в `site.config.json` предусмотрено поле `indexable`.
