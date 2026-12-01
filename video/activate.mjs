import { chromium } from '@playwright/test';
import { record } from './capture.mjs';
const browser = await chromium.connectOverCDP('http://localhost:9322');
const page = browser.contexts()[0].pages()[0];
console.log(await page.getByTestId('funding-balance').textContent());
await page.getByRole('heading', { name: 'Activate your account', exact: true }).scrollIntoViewIfNeeded();
await record(page, 'activation', async ({ click, hold }) => {
  await hold(1000);
  await click(page.getByRole('button', { name: 'Activate quantum-safe account', exact: true }));
  const modal = page.getByRole('dialog', { name: 'Open a transaction window', exact: true });
  await modal.waitFor({ timeout: 180000 });
  await hold(1000);
  await click(modal.getByRole('button', { name: 'Open window and continue', exact: true }));
  await page.getByRole('heading', { name: 'Ready for private payments', exact: true }).waitFor({ timeout: 600000 });
  await hold(1800);
  await click(page.locator('.grid section').filter({ has: page.getByRole('heading', { name: 'Ready for private payments', exact: true }) }).locator('summary').filter({ hasText: /^Details$/ }));
  await hold(3500);
});
process.exit();
