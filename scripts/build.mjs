import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { esc } from '../src/components/ui.mjs';
import { createModel } from '../src/data/site.mjs';
import { pages } from '../src/pages/pages.mjs';
import { renderPage } from '../src/templates/layout.mjs';

const root = await fs.realpath(fileURLToPath(new URL('../', import.meta.url)));
const dist = path.join(root, 'dist');
const model = createModel();
const publicAssets = ['assets/css', 'assets/js', 'assets/images', 'assets/icon.png'];
const css = await fs.readFile(path.join(root, 'assets/css/site.css'));
const js = await fs.readFile(path.join(root, 'assets/js/site.js'));
const version = createHash('sha256').update(css).update(js).digest('hex').slice(0, 12);
const basePath = model.production.pathname;
model.asset = (file) => `${model.href(file)}?v=${version}`;

async function write(relative, contents) {
  const target = path.join(dist, relative);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, contents, 'utf8');
}

const records = pages(model);
const routes = new Set(records.map(({ route }) => route));
if (routes.size !== records.length) throw new Error('Duplicate routes');
const existing = await fs.lstat(dist).catch((error) => {
  if (error.code !== 'ENOENT') throw error;
  return null;
});
if (existing) {
  if (!existing.isDirectory() || existing.isSymbolicLink() || await fs.realpath(dist) !== dist) {
    throw new Error(`Unsafe output directory: ${dist}`);
  }
  await fs.rm(dist, { recursive: true });
}
await fs.mkdir(dist);

for (const asset of publicAssets) {
  const target = path.join(dist, asset);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.cp(path.join(root, asset), target, { recursive: true });
}
const fontTarget = path.join(dist, 'assets/fonts');
await fs.mkdir(fontTarget, { recursive: true });
const fonts = {
  manrope: ['cyrillic-wght-normal', 'latin-wght-normal'],
  'playfair-display': ['cyrillic-wght-normal', 'latin-wght-normal', 'cyrillic-wght-italic']
};
for (const [family, variants] of Object.entries(fonts)) {
  const fontPackage = path.join(root, 'node_modules/@fontsource-variable', family);
  for (const variant of variants) {
    const file = `${family}-${variant}.woff2`;
    await fs.copyFile(path.join(fontPackage, 'files', file), path.join(fontTarget, file));
  }
  await fs.copyFile(path.join(fontPackage, 'LICENSE'), path.join(fontTarget, `${family}-LICENSE.txt`));
}

for (const page of records) {
  const file = page.notFound ? '404.html' : `${page.route}index.html`;
  await write(file, renderPage(model, page));
}
const sitemap = records.filter((page) => !page.notFound)
  .map(({ route }) => `  <url><loc>${esc(new URL(route, model.production).href)}</loc></url>`).join('\n');
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap}\n</urlset>\n`);
await write('robots.txt', `User-agent: *\nAllow: ${basePath}\nSitemap: ${new URL('sitemap.xml', model.production).href}\n`);
await write('.nojekyll', '');
console.log(`Built ${records.length} HTML pages for ${model.production.href}`);
