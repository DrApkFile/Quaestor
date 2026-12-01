import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
const browser = await chromium.connectOverCDP('http://localhost:9322');
const observations = [];
for (const [index, page] of browser.contexts().flatMap(context => context.pages()).entries()) {
  const url = page.url();
  const text = await page.locator('body').innerText();
  await page.screenshot({ path: `video/out/stills/blocked-${index}.png` });
  observations.push({ url, text });
}
writeFileSync('.accounts/v1/observations.json', JSON.stringify(observations), { mode: 0o600 });
console.log(observations.map(({ url, text }) => ({ url, connectionError: /could not be|could not be reached/.test(text), ready: text.includes('Ready for private payments') })));
await browser.close();
