import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { record } from './capture.mjs';
import { healthyProbe } from './v1b-health.mjs';
const origin='https://use-quaestor.vercel.app';
const demo=JSON.parse(readFileSync('apps/web/public/m7-demo.json'));
const path='video/capture/v1b-manifest.json';
const deployment=JSON.parse(readFileSync('/tmp/quaestor-v1b-deployed.json'));
const results=[];
const frame=locator=>locator.evaluate(element=>window.scrollTo({top:scrollY+element.getBoundingClientRect().top-180,behavior:'instant'}));
const save=()=>writeFileSync('evidence/v1b-scene-recovery.json',JSON.stringify({command:'QUAESTOR_V1B_CAPTURE=1 pnpm evidence --v1b-judge-path',origin,deployment,results,complete:results.length===3&&results.every(r=>r.status==='PASSED')},null,2)+'\n');
const browser=await chromium.launch({headless:true});
try{
 for(const scene of ['auditor','attacks','public']){
  const context=await browser.newContext({viewport:{width:1920,height:1080}}),page=await context.newPage();
  const probe=await healthyProbe();
  if(!probe)throw new Error('HEALTHY_PROBE_REQUIRED');
  const name=`v1b-${scene}-recovered-${Date.now()}`,at=new Date().toISOString();
  let logs=0;const errors=[];
  page.on('response',response=>{if(response.url().startsWith('https://evm-testnet.qore.host'))void(async()=>{try{const method=response.request().postDataJSON()?.method;if(method==='eth_getLogs'){logs++;if(logs%20===0)console.log(`READ_PROGRESS ${scene} logRequests=${logs}`);}const data=await response.json();if(data.error)errors.push({method,code:data.error.code,message:String(data.error.message).slice(0,400)});}catch{}})();});
  console.log('FILM_START '+scene);
  try{
   await page.goto(scene==='auditor'?origin:scene==='attacks'?origin+'/attack-lab':origin+'/app?view=public&book='+demo.honest,{timeout:90000});
   if(scene==='auditor')await page.getByRole('heading',{name:'Quaestor.',exact:true}).waitFor({timeout:90000});
   else await page.getByRole('button',{name:scene==='attacks'?'Read attack book from chain':'Check chain',exact:true}).waitFor({timeout:90000});
   await page.evaluate(()=>document.fonts.ready);
   await record(page,name,async({click,hold,mark})=>{
    await hold(1000);
    await click(scene==='auditor'?page.getByRole('link',{name:'Try the demo auditor',exact:true}):page.getByRole('button',{name:scene==='attacks'?'Read attack book from chain':'Check chain',exact:true}));
    await page.waitForFunction(scene=>!!document.querySelector('[role=alert]')||(scene==='auditor'?!!document.querySelector('[data-testid=audit-results]'):scene==='attacks'?!!document.querySelector('[data-testid=attack-holdings]'):!!document.querySelector('.results')),scene,{timeout:1800000});
    if(await page.locator('[role=alert]').count())throw new Error('LIVE_CHECK_ALERT');
    mark('RESULT_READY');
    const codes=await page.locator('[data-code]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-code')));
    if(scene==='auditor'){
     if(codes.filter(c=>c==='HOLDINGS_COVER_BOOKS').length!==2||codes.filter(c=>c==='MATCHED').length<3||!codes.includes('NOT_GRANTED')||codes.some(code=>['UNKNOWN','TAMPERED','UNBACKED','BLOB_UNAVAILABLE'].includes(code)))throw new Error('AUDITOR_VERDICTS_INCOMPLETE');
     await frame(page.locator('.period-result').nth(0));await hold(5000);
     await frame(page.locator('.period-result').nth(1));await hold(5000);
     await frame(page.locator('.period-result').nth(2));await hold(3000);
     const details=page.locator('summary').filter({hasText:/Proof details/}).first();
     await frame(details);await click(details);await hold(5000);
    }else if(scene==='attacks'){
     for(const [id,code] of [['attack-tampered','TAMPERED'],['attack-context','UNBACKED'],['attack-duplicate','UNBACKED'],['attack-holdings','HOLDINGS_SHORT']])if(await page.getByTestId(id).getAttribute('data-code')!==code)throw new Error('ATTACK_VERDICTS_INCOMPLETE');
     if(await page.getByTestId('attack-first').getAttribute('data-code')!=='MATCHED')throw new Error('FIRST_RECEIPT_NOT_MATCHED');
     if(await page.getByTestId('attack-context').getAttribute('title')!=='UNBACKED: WRONG_CONTEXT'||await page.getByTestId('attack-duplicate').getAttribute('title')!=='UNBACKED: DUPLICATE_PAYMENT')throw new Error('ATTACK_REASONS_INCOMPLETE');
     await frame(page.getByRole('heading',{name:'Changed ciphertext',exact:true}));await hold(7000);
     await frame(page.getByTestId('attack-holdings'));await hold(5000);
    }else{
     if(codes.includes('UNKNOWN')||codes.includes('BLOB_UNAVAILABLE')||codes.includes('TAMPERED')||!codes.includes('VERIFIED'))throw new Error('PUBLIC_VERIFICATION_INCOMPLETE');
     await frame(page.locator('.results'));await hold(3000);
     await frame(page.getByRole('heading',{name:'Anchored entries',exact:true}));await hold(4000);
    }
    mark('TOUR_COMPLETE');
   });
   const timing=JSON.parse(readFileSync(`video/capture/frames/${name}/timing.json`));
   const duration={auditor:24,attacks:16,public:10}[scene],tail={auditor:20,attacks:13,public:7}[scene];
   const manifest=JSON.parse(readFileSync(path));
   manifest[scene]={...manifest[scene],status:'CAPTURED',healthyProbe:probe,scenes:[name],duration:timing.duration,parts:[{scene:name,in:0,out:timing.duration,target:duration,head:1,tail}]};
   writeFileSync(path,JSON.stringify(manifest,null,2)+'\n');
   const codes=await page.locator('[data-code]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-code')));
   results.push({scene,at,status:'PASSED',probe,source:name,duration:timing.duration,logRequests:logs,codes,errors});
   console.log('FILM_PASSED '+scene);
  }catch(error){results.push({scene,at,status:'FAILED',probe,error:String(error).slice(0,500),logRequests:logs,errors});console.log('FILM_FAILED '+scene+' '+String(error).slice(0,220));}
  finally{save();await context.close();}
 }
}finally{await browser.close();}
if(!results.every(result=>result.status==='PASSED'))process.exitCode=1;
