import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
if(process.env.QUAESTOR_V1B_CAPTURE==='1'){
 await import('./v1b-recover-scenes.mjs');
 process.exit();
}
const root = new URL('../', import.meta.url);
const origin = 'https://use-quaestor.vercel.app';
const demo = JSON.parse(readFileSync(new URL('apps/web/public/m7-demo.json', root)));
const reportPath=new URL('evidence/v1b-judge-path.json',root);
const previousReport=existsSync(reportPath)?JSON.parse(readFileSync(reportPath)):{results:[]};
const interruptedAttempts=previousReport.interruptedAttempts??[];
const results=previousReport.results.filter(result=>{if(result.error?.includes('Target page, context or browser has been closed')){interruptedAttempts.push({...result,status:'INTERRUPTED',reason:'Collector repair; rerun required'});return false;}return true;});
const deployment=JSON.parse(readFileSync('/tmp/quaestor-v1b-deployed.json'));
const browser=await chromium.launch({headless:true});
for(let run=1;run<=3;run++){
 const context=await browser.newContext({viewport:{width:1920,height:1080}});
 for(const scene of ['auditor','attacks','public']){
  if(results.some(result=>result.run===run&&result.scene===scene))continue;
  const page=await context.newPage(),at=new Date().toISOString(),networkErrors=[],pending=[];
  page.on('response',response=>{
   if(!response.url().startsWith('https://evm-testnet.qore.host'))return;
   pending.push((async()=>{try{
    const body=await response.json();
    if(!response.ok()||body.error)networkErrors.push({status:response.status(),method:response.request().postDataJSON()?.method,error:body.error?{code:body.error.code,message:String(body.error.message).slice(0,600)}:null});
   }catch{networkErrors.push({status:response.status(),error:'RESPONSE_UNREADABLE'});}})());
  });
  console.log(`JUDGE_START run=${run} scene=${scene}`);
  try{
   await page.goto(scene==='attacks'?origin+'/attack-lab':scene==='public'?origin+'/app?view=public&book='+demo.honest:origin,{timeout:90000});
   if(scene==='auditor')await page.getByRole('link',{name:'Try the demo auditor',exact:true}).click();
   if(scene==='attacks')await page.getByRole('button',{name:'Read attack book from chain',exact:true}).click();
   if(scene==='public')await page.getByRole('button',{name:'Check chain',exact:true}).click();
   await page.waitForFunction(scene=>!!document.querySelector('[role=alert]')||(scene==='auditor'?!!document.querySelector('[data-testid=audit-results]'):scene==='attacks'?document.body.innerText.includes('Pinned M4 read block'):!!document.querySelector('.results')),scene,{timeout:300000});
   const codes=await page.locator('[data-code]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-code')));
   const attribute=async(id,name)=>await page.getByTestId(id).count()?page.getByTestId(id).getAttribute(name):null;
   const checks=scene==='auditor'?{twoCoveredPeriods:codes.filter(code=>code==='HOLDINGS_COVER_BOOKS').length===2,matchedEntries:codes.filter(code=>code==='MATCHED').length>=3,sealedPeriod:codes.includes('NOT_GRANTED')}:scene==='attacks'?{changedCiphertext:await attribute('attack-tampered','data-code')==='TAMPERED',reusedReceipt:await attribute('attack-context','title')==='UNBACKED: WRONG_CONTEXT',duplicatePayment:await attribute('attack-duplicate','title')==='UNBACKED: DUPLICATE_PAYMENT',shortHoldings:await attribute('attack-holdings','data-code')==='HOLDINGS_SHORT'}:{resultsVisible:await page.locator('.results').count()>0,noUnknown:!codes.includes('UNKNOWN')};
   results.push({run,scene,at,status:Object.values(checks).every(Boolean)?'PASSED':'FAILED',checks,codes,alert:await page.locator('[role=alert]').allTextContents(),networkErrors});
  }catch(error){results.push({run,scene,at,status:'FAILED',error:String(error).slice(0,500),networkErrors,codes:await page.locator('[data-code]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-code'))).catch(()=>[])});}
  await Promise.allSettled(pending);
  console.log(JSON.stringify(results.at(-1)));
  writeFileSync(reportPath,JSON.stringify({command:'pnpm evidence --v1b-judge-path',origin,deployment,interruptedAttempts,results,complete:results.length===9},null,2)+'\n');
  await page.close();
 }
 await context.close();
}
await browser.close();
