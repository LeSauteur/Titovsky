import { defineConfig } from '@playwright/test';

const local = 'http://127.0.0.1:4178/Titovsky/';
const production = process.env.TITOVSKY_PUBLIC_URL;

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  workers: 4,
  timeout: 35_000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: production || local,
    browserName: 'chromium',
    trace: 'retain-on-failure'
  },
  webServer: production ? undefined : {
    command: 'node scripts/serve.mjs',
    url: local,
    timeout: 20_000
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 } } },
    { name: 'laptop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'tablet', use: { viewport: { width: 768, height: 1024 }, hasTouch: true } },
    ...[[320, 640], [360, 780], [390, 844], [430, 932]].map(([width, height]) => ({
      name: width === 390 ? 'mobile' : `mobile-${width}`,
      use: { viewport: { width, height }, hasTouch: true, isMobile: true }
    }))
  ]
});
