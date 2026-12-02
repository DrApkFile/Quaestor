import { healthyProbe } from './v1b-health.mjs';
import { chromium, expect } from '@playwright/test';
import { readFileSync,writeFileSync } from 'node:fs';
import { record } from './capture.mjs';
const browser=await chromium.connectOverCDP('http://localhost:9322');
const page=browser.contexts()[0].pages()[0];
await page.goto('https://use-quaestor.vercel.app/app?view=account');
const {password}=JSON.parse(readFileSync('.accounts/v1/session.json'));
await page.getByLabel('Passphrase',{exact:true}).fill(password);
await page.getByRole('button',{name:'Unlock saved account',exact:true}).click();
await page.getByRole('heading',{name:'Activate your account',exact:true}).waitFor({timeout:180000});
await page.getByRole('heading',{name:'Activate your account',exact:true}).evaluate(element=>element.scrollIntoView({block:'start'}));
await page.waitForFunction(()=>!!window.quaestorM6,{}, {timeout:180000});
const address=await page.evaluate(()=>window.quaestorM6.snapshot().address);
if(address!=='qor1gumuhsxa3r3t9f6e5pxc4dz5nqujtrfpaq0w4f')throw new Error('PAYER_ADDRESS_MISMATCH');
await expect(page.getByRole('button',{name:/^(Activate quantum-safe account|Retry activation)$/})).toBeEnabled({timeout:600000});
const probe=await healthyProbe();
if(!probe)throw new Error('NO_HEALTHY_PROBE');
const attempt=process.argv[2]??'1';
const scene='v1b-activation-'+attempt;
try {
 await record(page,scene,async({click,hold,mark})=>{
  let markedCard=false;
  const action=page.getByRole('button',{name:/^(Activate quantum-safe account|Retry activation)$/});
  await click(action);
  for(let i=0;i<900;i++) {
   const modal=page.getByRole('dialog',{name:'Open a transaction window',exact:true});
   if(!markedCard&&(await modal.isVisible()||await page.getByText('Publishing your payment card (3/3)',{exact:true}).isVisible())){mark('CARD_PUBLICATION');markedCard=true;}
   if(await modal.isVisible())await click(modal.getByRole('button',{name:'Open window and continue',exact:true}));
   const ready=page.getByRole('heading',{name:'Ready for private payments',exact:true});
   if(await ready.isVisible()) {mark('READY');await hold(1500);const details=page.locator('.grid section').filter({has:ready}).locator('summary').filter({hasText:/^Details$/});await click(details);await hold(3500);return;}
   if(await page.getByRole('button',{name:'Retry activation',exact:true}).isEnabled().catch(()=>false))throw new Error('ACTIVATION_RETRY_FAILED');
   await hold(1000);
  }
  throw new Error('ACTIVATION_TIMEOUT');
 });
 const manifest=JSON.parse(readFileSync('video/capture/v1b-manifest.json'));
 const timing=JSON.parse(readFileSync(`video/capture/frames/${scene}/timing.json`));
 manifest.activation={status:'CAPTURED',healthyProbe:probe,scenes:[scene],duration:timing.duration,requiresOriginalRegistrationJoin:true};
 writeFileSync('video/capture/v1b-manifest.json',JSON.stringify(manifest,null,2));
 console.log('ACTIVATION_READY');
} catch(error){console.error(String(error));process.exitCode=1;}
process.exit();
