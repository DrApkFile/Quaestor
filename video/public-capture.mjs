import { chromium } from '@playwright/test';
import { record } from './capture.mjs';
const scene = process.argv[2];
const browser = await chromium.connectOverCDP('http://localhost:9322');
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await context.newPage();
const origin = 'https://use-quaestor.vercel.app';
if (scene === 'landing') {
  await page.goto(origin);
  await page.getByRole('heading', { name: 'Quaestor.' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await record(page, scene, async ({ hold }) => { await hold(10500); });
} else if (scene === 'auditor') {
  await page.goto(origin);
  await record(page, scene, async ({ click, hold }) => {
    await click(page.getByRole('link', { name: 'Try the demo auditor', exact: true }));
    await page.getByText('Holdings cover the books', { exact: true }).first().waitFor({ timeout: 600000 });
    await hold(3500);
    await page.getByText('Not shared with you', { exact: true }).scrollIntoViewIfNeeded();
    await hold(2500);
    await page.locator('summary').filter({ hasText: /Proof details/ }).first().scrollIntoViewIfNeeded();
    await click(page.locator('summary').filter({ hasText: /Proof details/ }).first());
    await hold(4500);
  });
} else if (scene === 'attacks') {
  await page.goto(`${origin}/attack-lab`);
  await record(page, scene, async ({ click, hold }) => {
    await hold(1000);
    await click(page.getByRole('button', { name: 'Read attack book from chain', exact: true }));
    await page.getByTestId('attack-holdings').waitFor({ timeout: 600000 });
    await hold(3000);
    await page.getByTestId('attack-holdings').scrollIntoViewIfNeeded();
    await hold(5000);
  });
} else if (scene === 'public') {
  const demo = await (await context.request.get(`${origin}/m7-demo.json`)).json();
  await page.goto(`${origin}/app?view=public&book=${demo.honest}`);
  await record(page, scene, async ({ click, hold }) => {
    await hold(1000);
    await click(page.getByRole('button', { name: 'Check chain', exact: true }));
    await page.getByRole('progressbar', { name: 'Reading public records', exact: true }).waitFor({ state: 'detached', timeout: 600000 });
    await hold(3500);
    await page.evaluate(() => window.scrollBy(0, 500));
    await hold(3000);
  });
} else throw new Error('UNKNOWN_SCENE');
await context.close();
process.exit();
