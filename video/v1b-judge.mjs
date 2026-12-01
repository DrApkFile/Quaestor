import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const origin = 'https://use-quaestor.vercel.app';
const demo = JSON.parse(readFileSync(new URL('apps/web/public/m7-demo.json', root)));
const browser = await chromium.launch({ headless: true });
const results = [];
for (let run = 1; run <= 3; run++) {
 const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
 for (const scene of ['auditor','attacks','public']) {
  const page = await context.newPage();
  const at = new Date().toISOString();
  try {
   await page.goto(scene === 'attacks' ? origin+'/attack-lab' : scene === 'public' ? origin+'/app?view=public&book='+demo.honest : origin, { timeout: 90000 });
   if (scene === 'auditor') await page.getByRole('link', { name: 'Try the demo auditor', exact: true }).click();
   if (scene === 'attacks') await page.getByRole('button', { name: 'Read attack book from chain', exact: true }).click();
   if (scene === 'public') await page.getByRole('button', { name: 'Check chain', exact: true }).click();
   await page.waitForFunction(scene => scene === 'auditor' ? document.body.innerText.includes('Holdings cover the books') || !!document.querySelector('[role=alert]') : scene === 'attacks' ? !!document.querySelector('[data-testid=attack-holdings]') || !!document.querySelector('[role=alert]') : !!document.querySelector('.results') || !!document.querySelector('[role=alert]'), scene, { timeout: 300000 });
   const text = await page.locator('body').innerText();
   const codes = await page.locator('[data-code]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-code')));
   const checks = scene === 'auditor' ? { twoCoveredPeriods: codes.filter(code => code === 'HOLDINGS_COVER_BOOKS').length === 2, matchedEntries: codes.filter(code => code === 'MATCHED').length >= 3, sealedPeriod: codes.includes('NOT_GRANTED') } : scene === 'attacks' ? { changedCiphertext: await page.getByTestId('attack-tampered').getAttribute('data-code') === 'TAMPERED', reusedReceipt: await page.getByTestId('attack-context').getAttribute('title') === 'UNBACKED: WRONG_CONTEXT', duplicatePayment: await page.getByTestId('attack-duplicate').getAttribute('title') === 'UNBACKED: DUPLICATE_PAYMENT', shortHoldings: await page.getByTestId('attack-holdings').getAttribute('data-code') === 'HOLDINGS_SHORT' } : { resultsVisible: await page.locator('.results').count() > 0, noUnknown: !codes.includes('UNKNOWN') };
   results.push({ run, scene, at, status: Object.values(checks).every(Boolean) ? 'PASSED' : 'FAILED', checks, codes, alert: await page.locator('[role=alert]').allTextContents() });
  } catch (error) { results.push({ run, scene, at, status:'FAILED', error: String(error).slice(0,500) }); }
  console.log(JSON.stringify(results.at(-1)));
  writeFileSync(new URL('evidence/v1b-judge-path.json', root), JSON.stringify({ command:'pnpm evidence --v1b-judge-path', origin, results, complete:results.length===9 },null,2)+'\n');
  await page.close();
 }
 await context.close();
}
await browser.close();
