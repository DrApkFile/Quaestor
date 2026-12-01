import { chromium, expect } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { writeFileSync, existsSync } from 'node:fs';
const privateDir = new URL('../.accounts/v1/', import.meta.url);
if (existsSync(new URL('session.json', privateDir))) throw new Error('FRESH_SESSION_ALREADY_EXISTS');
const password = randomBytes(32).toString('base64url');
writeFileSync(new URL('session.json', privateDir), JSON.stringify({ password }), { mode: 0o600 });
const context = await chromium.launchPersistentContext(new URL('profile', privateDir).pathname, {
  headless: true, viewport: { width: 1920, height: 1080 },
  args: ['--remote-debugging-port=9322'], acceptDownloads: true,
});
const page = context.pages()[0];
await page.goto('https://use-quaestor.vercel.app/app?view=account');
await page.getByLabel('Passphrase', { exact: true }).fill(password);
await page.getByRole('button', { name: 'Create account', exact: true }).click();
const downloadButton = page.getByRole('button', { name: 'Download backup', exact: true });
await expect(downloadButton).toBeEnabled({ timeout: 180000 });
const download = page.waitForEvent('download', { timeout: 180000 });
await downloadButton.click();
await (await download).saveAs(new URL('backup.json', privateDir).pathname);
await page.waitForFunction(() => !!window.quaestorM6, {}, { timeout: 120000 });
await page.getByRole('progressbar', { name: 'Account operation', exact: true }).waitFor({ state: 'detached', timeout: 120000 });
const address = await page.getByTestId('funding-address').textContent();
if (!/^qor1[a-z0-9]+$/.test(address)) throw new Error('ADDRESS_REQUIRED');
writeFileSync(new URL('funding.json', privateDir), JSON.stringify({ address }), { mode: 0o600 });
await page.getByRole('heading', { name: 'Activate your account', exact: true }).scrollIntoViewIfNeeded();
console.log(`MANUAL_FAUCET_REQUIRED ${address}`);
console.log('Browser retained locally on CDP port 9322; no recording during account creation or backup.');
await new Promise(() => {});
