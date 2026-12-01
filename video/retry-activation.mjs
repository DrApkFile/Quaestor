import { chromium } from '@playwright/test';
import { record } from './capture.mjs';
const browser = await chromium.connectOverCDP('http://localhost:9322');
const page = browser.contexts().flatMap(c => c.pages()).find(p => p.url().includes('view=account'));
await record(page, 'activation-retry', async ({ click, hold }) => {
  await click(page.getByRole('button', { name: 'Retry activation', exact: true }));
  const modal = page.getByRole('dialog', { name: 'Open a transaction window', exact: true });
  for (let i = 0; i < 240; i++) {
    if (await modal.isVisible()) await click(modal.getByRole('button', { name: 'Open window and continue', exact: true }));
    if (await page.getByRole('heading', { name: 'Ready for private payments', exact: true }).isVisible()) {
      await click(page.locator('.grid section').filter({ has: page.getByRole('heading', { name: 'Ready for private payments', exact: true }) }).locator('summary').filter({ hasText: /^Details$/ }));
      await hold(4000);
      return;
    }
    if (await page.getByRole('button', { name: 'Retry activation', exact: true }).isEnabled().catch(() => false)) throw new Error('ACTIVATION_RETRY_FAILED');
    await hold(1000);
  }
  throw new Error('ACTIVATION_TIMEOUT');
});
process.exit();
