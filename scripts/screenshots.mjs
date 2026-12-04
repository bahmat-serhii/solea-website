// Full-page screenshots at the key breakpoints + console error check.
// Usage: node scripts/screenshots.mjs <outDir> [url]
// Uses the locally installed Google Chrome (no browser download needed).
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const outDir = process.argv[2] || 'screenshots';
const url = process.argv[3] || 'http://localhost:8080/';
mkdirSync(outDir, { recursive: true });

const widths = [
  { name: 'desktop-1920', width: 1920, height: 960 },
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'desktop-1200', width: 1200, height: 800 },
  { name: 'tablet-1024', width: 1024, height: 768 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-320', width: 320, height: 640 },
];

const browser = await chromium.launch({ channel: 'chrome' });
for (const vp of widths) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  const errors = [];
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('requestfailed', (req) => errors.push(`request failed: ${req.url()}`));
  await page.goto(url, { waitUntil: 'networkidle' });
  // Load every lazy image before the full-page capture
  await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; }));
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => [...document.images].filter((i) => i.offsetParent).every((i) => i.complete && i.naturalWidth), null, { timeout: 15000 }).catch(() => errors.push('some visible images did not load'));
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await page.screenshot({ path: `${outDir}/${vp.name}.png`, fullPage: true });
  console.log(`${vp.name.padEnd(14)} height=${await page.evaluate(() => document.body.scrollHeight)} hOverflow=${overflow} errors=${errors.length ? errors.join(' | ') : 0}`);
  await page.close();
}
await browser.close();
process.exit(0);
