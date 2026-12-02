import { healthyProbe } from './v1b-health.mjs';
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { record } from './capture.mjs';
const origin='https://use-quaestor.vercel.app';
const browser=await chromium.connectOverCDP('http://localhost:9322');
const manifest={};
const save=()=>writeFileSync('video/capture/v1b-manifest.json',JSON.stringify(manifest,null,2)+'\n');

for(const scene of ['landing','auditor','attacks','public']) {
 manifest[scene]={status:'PENDING', attempts:[]};
 for(let attempt=1;attempt<=2;attempt++) {
  const probe=await healthyProbe();
  if(!probe) { manifest[scene].reason='LATEST_PROBE_UNHEALTHY';save();break; }
  const context=await browser.newContext({viewport:{width:1920,height:1080}});
  const page=await context.newPage();
  const name=`v1b-${scene}-${attempt}`;
  try {
   await page.goto(scene==='attacks'?origin+'/attack-lab':scene==='public'?origin+'/app?view=public&book='+JSON.parse(readFileSync('apps/web/public/m7-demo.json')).honest:origin);
   await record(page,name,async({click,hold})=>{
    if(scene==='landing') return await hold(10500);
    if(scene==='auditor') await click(page.getByRole('link',{name:'Try the demo auditor',exact:true}));
    if(scene==='attacks') await click(page.getByRole('button',{name:'Read attack book from chain',exact:true}));
    if(scene==='public') await click(page.getByRole('button',{name:'Check chain',exact:true}));
    await page.waitForFunction(scene=>!!document.querySelector('[role=alert]')||(scene==='auditor'?!!document.querySelector('[data-testid=audit-results]'):scene==='attacks'?document.body.innerText.includes('Pinned M4 read block'):!!document.querySelector('.results')),scene,{timeout:360000});
    if(await page.locator('[role=alert]').count())throw new Error('LIVE_READ_FAILED');
    if(scene==='attacks') {
     for(const [id,code] of [['attack-tampered','TAMPERED'],['attack-context','UNBACKED'],['attack-duplicate','UNBACKED'],['attack-holdings','HOLDINGS_SHORT']]) if(await page.getByTestId(id).getAttribute('data-code')!==code)throw new Error('ATTACK_RESULT_MISMATCH');
    }
    if(scene==='auditor' && await page.locator('[data-code=HOLDINGS_COVER_BOOKS]').count()!==2)throw new Error('AUDITOR_RESULT_MISMATCH');
    await hold(3000);
    if(scene==='auditor') {
     await page.getByText('Not shared with you',{exact:true}).scrollIntoViewIfNeeded();await hold(2000);
     await page.locator('summary').filter({hasText:/Proof details/}).first().scrollIntoViewIfNeeded();
     await click(page.locator('summary').filter({hasText:/Proof details/}).first());
    }
    if(scene==='attacks') await page.getByTestId('attack-holdings').scrollIntoViewIfNeeded();
    await hold(4000);
   });
   const timing=JSON.parse(readFileSync(`video/capture/frames/${name}/timing.json`));
   manifest[scene]={...manifest[scene],status:'CAPTURED',healthyProbe:probe,scenes:[name],duration:timing.duration};save();
   break;
  } catch(error) {manifest[scene].attempts.push({attempt,healthyProbe:probe,error:String(error).slice(0,400)});save();}
  finally {await context.close();}
 }
 console.log(scene+': '+manifest[scene].status);
}
process.exit();
