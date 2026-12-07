import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import regionData from '../src/data/regions.json' with { type: 'json' };
import { createModel } from '../src/data/site.mjs';
import { pages } from '../src/pages/pages.mjs';

const model = createModel();
const generated = pages(model);
const dist = new URL('../dist/', import.meta.url);
const base = model.production.pathname;
const htmlFiles = await fs.readdir(dist, { recursive: true });
const htmlByPath = new Map(await Promise.all(htmlFiles.filter((file) => file.endsWith('.html')).map(async (file) => {
  const relative = file.split(path.sep).join('/');
  return [`/${relative}`, await fs.readFile(new URL(relative, dist), 'utf8')];
})));
const idsByPage = new Map([...htmlByPath].map(([file, html]) => [file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]))]));
const assets = new Set(htmlFiles.map((file) => file.split(path.sep).join('/')));
const htmlFor = (route) => htmlByPath.get(`/${route}index.html`);
const cardCount = (html) => [...html.matchAll(/ data-card="/g)].length;

test('all pages have unique metadata, valid headings, and the correct publication directives', async () => {
  assert.equal(htmlByPath.size, generated.length);
  const titles = new Set();
  const descriptions = new Set();
  for (const page of generated) {
    const html = page.notFound ? htmlByPath.get('/404.html') : htmlFor(page.route);
    assert.ok(html, page.route);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(title?.includes('Домиан'), page.route);
    assert.ok(description && !descriptions.has(description), page.route);
    assert.ok(!titles.has(title), page.route);
    titles.add(title);
    descriptions.add(description);
    assert.equal([...html.matchAll(/<h1(?:\s|>)/g)].length, 1, page.route);
    assert.ok(html.includes('lang="ru"'), page.route);
    assert.ok(html.includes(`name="robots" content="${model.site.indexable && !page.notFound ? 'index,follow' : 'noindex,follow'}"`), page.route);
    assert.ok(html.includes(`property="og:url" content="${new URL(page.route, model.production).href}"`), page.route);
    if (!page.notFound) assert.ok(html.includes(`rel="canonical" href="${new URL(page.route, model.production).href}"`), page.route);
    assert.doesNotMatch(html, /<form|assets\/originals/);
    for (const planned of regionData.filter(({ status }) => status === 'planned')) {
      assert.ok(!html.includes(`goroda/${planned.id}/`), page.route);
    }
  }
  const sitemap = await fs.readFile(new URL('sitemap.xml', dist), 'utf8');
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]),
    generated.filter((page) => !page.notFound).map((page) => new URL(page.route, model.production).href));
  const robots = await fs.readFile(new URL('robots.txt', dist), 'utf8');
  assert.ok(robots.includes(`Allow: ${base}`));
  assert.ok(robots.includes(`Sitemap: ${new URL('sitemap.xml', model.production).href}`));
});

test('every internal URL, anchor, font and responsive image resolves from the Pages base path', async () => {
  for (const [file, html] of htmlByPath) {
    const substrings = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
    for (const [, candidates] of html.matchAll(/\ssrcset="([^"]+)"/g)) {
      substrings.push(...candidates.split(', ').map((candidate) => {
        assert.match(candidate, / \d+w$/);
        return candidate.split(' ')[0];
      }));
    }
    for (const src of substrings) {
      const url = new URL(src, new URL(file.slice(1).replace(/index\.html$/, ''), model.production));
      if (url.origin !== model.production.origin) continue;
      assert.ok(url.pathname.startsWith(base), `${file}: ${src}`);
      const relative = url.pathname.slice(base.length);
      const target = !relative || relative.endsWith('/') ? `${relative}index.html` : relative;
      assert.ok(assets.has(target), `${file}: ${src}`);
      if (url.hash) assert.ok(idsByPage.get(`/${target}`)?.has(url.hash.slice(1)), `${file}: ${src}`);
    }
    for (const [image] of html.matchAll(/<img [^>]+>/g)) {
      assert.match(image, / width="\d+" height="\d+" alt="/);
      if (image.includes('class="brand-image"')) {
        assert.ok(image.includes(`src="${base}assets/brand/domian-d.svg"`), file);
        continue;
      }
      assert.match(image, / srcset="[^"]+" sizes="[^"]+"/);
      assert.match(image, / loading="(?:eager|lazy)"/);
    }
    for (const [, ogImage] of html.matchAll(/property="og:image" content="([^"]+)"/g)) {
      assert.ok(assets.has(new URL(ogImage).pathname.slice(base.length)), file);
    }
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)];
    assert.equal(ids.length, idsByPage.get(file).size, `Duplicated id: ${file}`);
  }
  const css = await fs.readFile(new URL('assets/css/site.css', dist), 'utf8');
  for (const [, source] of css.matchAll(/url\("(\.\.\/fonts\/[^"]+)"\)/g)) {
    assert.ok(assets.has(new URL(source, new URL('assets/css/site.css', model.production)).pathname.slice(base.length)));
  }
});

test('each active region has eight categories with labelled examples or verified listings', () => {
  const active = regionData.filter(({ status }) => status === 'active');
  assert.deepEqual(model.regions.map(({ id }) => id), active.map(({ id }) => id));
  assert.equal(model.categories.length, 8);
  assert.equal(new Set([...model.demos.values()].flat().map(({ id }) => id)).size, 160);
  let total = 0;
  let demonstrationCategories = 0;
  for (const region of model.regions) {
    const city = htmlFor(model.routes.city(region));
    assert.ok(city.includes(`data-office="${region.id}"`));
    for (const category of model.categories) {
      const route = model.routes.category(category, region);
      const html = htmlFor(route);
      assert.ok(city.includes(`href="${base}${route}"`));
      const expected = model.cards(category, region);
      assert.equal(cardCount(html), expected.length);
      if (expected[0].kind === 'demo') {
        demonstrationCategories += 1;
        assert.equal([...html.matchAll(/Демонстрационный пример<\/p>/g)].length, 20);
        assert.doesNotMatch(html, /property-price|data-kind="listing"/);
        total += cardCount(html);
      }
    }
  }
  assert.equal(total, demonstrationCategories * 20);
  let previews = 0;
  for (const [index, category] of model.categories.entries()) {
    const expected = model.cards(category);
    assert.equal(cardCount(htmlFor(model.routes.category(category))), expected.length);
    previews += Math.min(expected.length, index < 4 ? 2 : 1);
  }
  assert.equal(cardCount(htmlFor('')), previews);
});

test('a later city reuses the full page set, and only verified listings replace demos in its category', () => {
  const [existing] = model.regions;
  const region = { ...existing, id: 'test-city', name: 'Тестовый город', locative: 'тестовом городе' };
  const draft = { id: 'draft-example', regionId: region.id, categoryId: 'apartments', verified: false };
  const added = createModel({ regionData: [...model.regions, region], listingData: [draft] });
  assert.equal(added.regions.length, model.regions.length + 1);
  assert.equal(pages(added).length, generated.length + 9);
  assert.equal(added.cards(added.categories[0], region).length, 20);
  const verified = { ...draft, verified: true, image: 'open-plan', title: 'Проверочный объект', source: 'Тестовый источник', priceRub: 4_000_000 };
  const withListing = createModel({ regionData: [...model.regions, region], listingData: [draft, verified] });
  assert.deepEqual(withListing.cards(withListing.categories[0], region).map(({ id, kind }) => [id, kind]), [[verified.id, 'listing']]);
  assert.equal(withListing.cards(withListing.categories[0], existing).length, 20);
});

test('media is locally hosted, deduplicated and originals match the documented SHA-256', async () => {
  const items = Object.values(model.media);
  assert.equal(items.length, new Set(items.map(({ sha256 }) => sha256)).size);
  assert.ok(items.length >= 50);
  for (const { alt, sources, original, sha256 } of items) {
    assert.ok(alt);
    assert.ok(sources.length >= 3);
    let previous = 0;
    for (const { src, width, height } of sources) {
      assert.ok(assets.has(src), src);
      assert.ok(width > previous && height > 0, src);
      previous = width;
    }
    if (original) {
      const bytes = await fs.readFile(new URL(`../${original}`, import.meta.url));
      assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256);
      assert.ok(!assets.has(original));
    }
  }
});
