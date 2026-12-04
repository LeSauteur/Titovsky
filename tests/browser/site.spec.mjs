import { test, expect } from '@playwright/test';
import { createModel } from '../../src/data/site.mjs';

const model = createModel();
const parking = model.categories.find(({ id }) => id === 'parking');

const cacheBust = process.env.TITOVSKY_RELEASE;
const source = process.env.TITOVSKY_PUBLIC_URL ? 'production' : 'local';

async function open(page, path = './') {
  const response = await page.goto(cacheBust ? `${path}?release=${encodeURIComponent(cacheBust)}` : path);
  expect(response?.ok()).toBe(true);
}

function captureFailures(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  return errors;
}

async function assertLayout(page) {
  await page.waitForLoadState('load');
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width + 1);
}

async function assertImages(page) {
  const failed = await page.locator('main img').evaluateAll(async (images) => {
    for (const image of images) if (image.loading === 'lazy') image.loading = 'eager';
    const checks = await Promise.all(images.map(async (image) => {
      try {
        await image.decode();
        const actualWidth = image.currentSrc.match(/-(\d+)\.webp/)?.[1];
        const widths = image.srcset.split(',').map((entry) => entry.trim().split(' ')[1]);
        return actualWidth && widths.includes(`${actualWidth}w`) && image.naturalWidth > 0 ? null : image.src;
      } catch {
        return image.src;
      }
    }));
    return checks.filter(Boolean);
  });
  expect(failed).toEqual([]);
}

async function screenshot(page, info, name) {
  await page.screenshot({ path: `artifacts/screenshots/${source}/${info.project.name}-${name}.png`, fullPage: true, animations: 'disabled' });
}

test('главная, фильтр, навигация и равноправные города', async ({ page }, info) => {
  const errors = captureFailures(page);
  await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Недвижимость Ростовской области');
  const nav = page.getByRole('navigation', { name: 'Главное меню' });
  const button = page.getByRole('button', { name: 'Меню' });
  if (page.viewportSize().width <= 820) {
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(nav).toBeHidden();
    await button.click();
    await expect(nav).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await expect(button).toBeFocused();
    await button.blur();
    await button.click();
    await nav.getByRole('link', { name: 'Контакты' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Найти офис');
    await page.goBack();
    await expect(page.locator('#cities')).toBeAttached();
  } else {
    await expect(nav).toBeVisible();
    await expect(button).toBeHidden();
  }
  const cities = page.locator('#cities .region-links a');
  await expect(cities).toHaveCount(model.regions.length);
  await page.evaluate(() => document.fonts.ready);
  const cityGeometry = await cities.evaluateAll((links) => links.map((link) => {
    const { left, right, top } = link.getBoundingClientRect();
    const label = link.lastElementChild.getBoundingClientRect();
    return { left, right, top, bottom: link.getBoundingClientRect().bottom, paddingAfterLabel: right - label.right };
  }));
  for (const [index, city] of cityGeometry.entries()) {
    expect(city.bottom - city.top).toBeGreaterThanOrEqual(44);
    expect(city.paddingAfterLabel).toBeCloseTo(12, 0);
    const previous = cityGeometry[index - 1];
    if (previous) expect(city.top - previous.bottom).toBeCloseTo(10, 0);
  }
  await expect(page.locator('#categories .category-tile')).toHaveCount(8);
  const filter = page.getByLabel('Показать', { exact: true });
  const previews = model.categories.reduce((total, category, index) => total + Math.min(model.cards(category).length, index < 4 ? 2 : 1), 0);
  await expect(page.locator('#showcase article:visible')).toHaveCount(previews);
  await filter.selectOption('parking');
  await expect(page.locator('#showcase article:visible')).toHaveCount(1);
  await expect(page.locator('#showcase article:visible')).toHaveAttribute('data-category', 'parking');
  await expect(page.locator('#showcase [role="status"]')).toHaveText(`Показано: 1 из ${previews}`);
  await filter.selectOption('all');
  await assertImages(page);
  await assertLayout(page);
  await screenshot(page, info, 'home');
  await page.locator('#cities').getByRole('link', { name: 'Каменск-Шахтинский' }).click();
  await expect(page).toHaveURL(/\/goroda\/kamensk-shakhtinsky\/$/);
  await expect(page.locator('#office address')).toHaveText('ул. Ворошилова, 13');
  await expect(page.locator('#categories .category-tile')).toHaveCount(8);
  await assertImages(page);
  await assertLayout(page);
  await screenshot(page, info, 'city');
  expect(errors).toEqual([]);
});

test('переходы по категориям и офисам, фото и метаданные', async ({ page }, info) => {
  const errors = captureFailures(page);
  await open(page, 'goroda/shakhty/apartments/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Квартиры в Шахтах');
  const shakhty = model.regions.find(({ id }) => id === 'shakhty');
  const apartments = model.categories.find(({ id }) => id === 'apartments');
  const inventory = model.cards(apartments, shakhty);
  await expect(page.locator('#selection [data-card]')).toHaveCount(inventory.length);
  if (inventory[0].kind === 'demo') {
    await expect(page.locator('#selection .property-status')).toHaveText(Array(20).fill('Демонстрационный пример'));
  }
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', model.site.indexable ? 'index,follow' : 'noindex,follow');
  await assertLayout(page);
  await assertImages(page);
  await screenshot(page, info, 'category');
  await page.getByRole('navigation', { name: 'Витрина по городам' }).getByRole('link', { name: 'Донецк' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Квартиры в Донецке');
  await page.getByRole('navigation', { name: 'Другие категории' }).getByRole('link', { name: 'Гаражи и парковки' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Гаражи и парковки в Донецке');
  const donetsk = model.regions.find(({ id }) => id === 'donetsk');
  await expect(page.locator('#selection [data-card]')).toHaveCount(model.cards(parking, donetsk).length);
  await assertLayout(page);
  await assertImages(page);
  await page.locator('.related-categories').getByRole('link', { name: 'Адреса офисов' }).click();
  await expect(page.locator('#office address')).toHaveText('ул. Ленина, 9');
  await open(page, 'kontakty/');
  await expect(page.locator('main address')).toHaveCount(model.regions.length);
  for (const link of await page.getByRole('link', { name: /Открыть на карте/ }).all()) {
    await expect(link).toHaveAttribute('href', /^https:\/\/yandex\.ru\/maps\/\?text=/);
  }
  await assertLayout(page);
  await screenshot(page, info, 'contacts');
  await open(page, 'nedvizhimost/');
  await expect(page.locator('main .category-tile')).toHaveCount(8);
  await assertImages(page);
  await assertLayout(page);
  expect(errors).toEqual([]);
});
