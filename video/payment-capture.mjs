import { chromium } from '@playwright/test';
import { record } from './capture.mjs';
const scene = process.argv[2];
const browser = await chromium.connectOverCDP('http://localhost:9322');
const page = browser.contexts()[0].pages()[0];
const nav = name => page.getByRole('navigation').getByRole('button', { name, exact: true });
await nav(scene === 'deposit' ? 'Wallet' : 'Pay').click();
await page.evaluate(() => scrollTo(0, 0));
await record(page, scene, async ({ click, hold }) => {
  await hold(1000);
  if (scene === 'deposit') await page.getByLabel('Deposit amount', { exact: true }).fill('2');
  else {
    await page.getByLabel('Recipient qor1 address', { exact: true }).fill('qor1uz3zu3883m06vcguymnkxema9uantwxn8dmmw2');
    await page.getByLabel('Payment amount', { exact: true }).fill('0.5');
  }
  await hold(1200);
  await click(page.getByRole('button', { name: scene === 'deposit' ? 'Deposit privately' : 'Prove and pay', exact: true }));
  const modal = page.getByRole('dialog', { name: 'Open a transaction window', exact: true });
  const work = page.locator('.workflow');
  while (await work.getAttribute('aria-busy') === 'true') {
    if (await modal.isVisible()) {
      await hold(1000);
      await click(modal.getByRole('button', { name: 'Open window and continue', exact: true }));
    }
    await hold(500);
  }
  if (await page.getByTestId('workflow-error').isVisible()) throw new Error('UI_OPERATION_FAILED');
  await hold(4000);
});
console.log(JSON.stringify(await page.evaluate(() => window.quaestorM6.snapshot())));
process.exit();
