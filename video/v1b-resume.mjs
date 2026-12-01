import { chromium } from '@playwright/test';
const context = await chromium.launchPersistentContext(new URL('../.accounts/v1/profile', import.meta.url).pathname, { headless: true, viewport: { width: 1920, height: 1080 }, args: ['--remote-debugging-port=9322'], acceptDownloads: true });
console.log('Existing payer profile resumed without creating or registering an account.');
await new Promise(() => {});
