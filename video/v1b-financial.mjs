import { saveLiveBackup } from './v1b-backup.mjs';
import { healthyProbe } from './v1b-health.mjs';
import { chromium, expect } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { record } from './capture.mjs';
const scene=process.argv[2];
if(!['business','deposit','payment','supplier'].includes(scene))throw new Error('SCENE_REQUIRED');
const browser=await chromium.connectOverCDP('http://localhost:9322');
const manifest=JSON.parse(readFileSync('video/capture/v1b-manifest.json'));
let preparationPhase='START';
const preparing=phase=>{preparationPhase=phase;console.log(scene+': '+phase);};
const save=()=>{const latest=JSON.parse(readFileSync('video/capture/v1b-manifest.json'));const key=scene==='supplier'?'receive':scene;latest[key]=manifest[key];writeFileSync('video/capture/v1b-manifest.json',JSON.stringify(latest,null,2)+'\n');};
process.on('uncaughtException',()=>{manifest[scene==='supplier'?'receive':scene]={status:'PENDING',reason:'CAPTURE_PREPARATION_FAILED',phase:preparationPhase};save();console.log(scene+': CAPTURE_PREPARATION_FAILED '+preparationPhase);process.exit(1);});

let context=browser.contexts()[0],page=context.pages()[0];
if(['business','supplier'].includes(scene)){
 const fixtures=JSON.parse(readFileSync('.accounts/m7b-browser/fixtures.json'));
 const role=scene==='business'?'business':'supplier1';
 context=await browser.newContext({viewport:{width:1920,height:1080},acceptDownloads:true});page=await context.newPage();
 preparing('OPEN_ACCOUNT');
 await page.goto('https://use-quaestor.vercel.app/app?view=account');
 preparing('RESTORE_ENCRYPTED_BACKUP');
 await page.getByLabel('Passphrase',{exact:true}).fill(fixtures.password);
 await page.getByLabel('Restore encrypted backup',{exact:true}).setInputFiles(role==='business'?resolve('.accounts/m7b-browser/business-complete.json'):fixtures.roles[role].backup);
 const button=page.getByRole('button',{name:'Download backup',exact:true});
 preparing('WAIT_BACKUP_READY');
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(button=>button.textContent==='Download backup'&&!button.disabled)||!!document.querySelector('[role=alert]'),{}, {timeout:600000});
 if(await page.locator('[role=alert]').count())throw new Error('ACCOUNT_RESTORE_REFUSED');
 await expect(button).toBeEnabled({timeout:600000});
 preparing('DOWNLOAD_BACKUP_UNRECORDED');
 const download=page.waitForEvent('download',{timeout:180000});await button.click();
 await(await download).saveAs(resolve(`.accounts/v1b-${role}-backup.json`));
 preparing('WAIT_LOCAL_RUNTIME');
 await page.waitForFunction(()=>!!window.quaestorM6,{}, {timeout:600000});
 const address=await page.evaluate(()=>window.quaestorM6.snapshot().address);
 if(address!==fixtures.roles[role].address||(role==='supplier1'&&address!=='qor1uz3zu3883m06vcguymnkxema9uantwxn8dmmw2'))throw new Error('RESTORED_ADDRESS_MISMATCH');
}else{
 const address=await page.evaluate(()=>window.quaestorM6?.snapshot().address);
 if(address!=='qor1gumuhsxa3r3t9f6e5pxc4dz5nqujtrfpaq0w4f')throw new Error('PAYER_ADDRESS_MISMATCH');
}
preparing('OPEN_VIEW');
const nav=name=>page.getByRole('navigation').getByRole('button',{name,exact:true});
await nav(({business:'Books',deposit:'Wallet',payment:'Pay',supplier:'Receive'})[scene]).click();
await page.evaluate(()=>scrollTo(0,0));
if(scene==='deposit')await page.getByLabel('Deposit amount',{exact:true}).fill('2');
if(scene==='payment'){
 await page.getByLabel('Recipient qor1 address',{exact:true}).fill('qor1uz3zu3883m06vcguymnkxema9uantwxn8dmmw2');
 await page.getByLabel('Payment amount',{exact:true}).fill('0.5');
}
let northwindId;
if(scene==='business'){
 preparing('SELECT_RESTORED_NORTHWIND');
 const bookSelect=page.getByLabel('Book',{exact:true});
 await bookSelect.waitFor({state:'visible',timeout:180000});
 const choices=await bookSelect.locator('option').evaluateAll(options=>options.map(option=>({value:option.value,label:option.textContent})));
 const target=JSON.parse(readFileSync('apps/web/public/m7-demo.json')).honest;
 const northwind=choices.find(option=>option.value===target)??choices.filter(option=>/Northwind/i.test(option.label)).at(-1);
 if(!northwind)throw new Error('NORTHWIND_BACKUP_BOOK_REQUIRED');
 northwindId=northwind.value;
 await page.getByLabel('Book',{exact:true}).selectOption(northwindId);
 await page.getByRole('heading').filter({hasText:/Northwind/i}).first().evaluate(element=>scrollTo(0,scrollY+element.getBoundingClientRect().top-180));
}
const before=await page.evaluate(()=>window.quaestorM6.snapshot());
const previous= new Set(before.payments.map(p=>p.commitment));
const operationScene=scene==='supplier'?'receive':scene;
manifest[operationScene]={status:'PENDING',attempts:[]};save();
for(let attempt=1;attempt<=2;attempt++){
 const probe=await healthyProbe();
 if(!probe){manifest[operationScene].reason='LATEST_PROBE_UNHEALTHY';save();break;}
 const name=`v1b-${operationScene}-${process.argv[3]??'live'}-${attempt}`;
 try{
  await record(page,name,async({click,hold})=>{
   await hold(1000);
   if(scene==='business'){await page.getByTestId('book-id').waitFor();await hold(4500);await click(nav('Grants'));await page.getByLabel('Grant book',{exact:true}).selectOption(northwindId);await page.getByRole('heading',{name:'Grant transactions',exact:true}).waitFor();await page.getByLabel('Grant book',{exact:true}).evaluate(element=>scrollTo(0,scrollY+element.getBoundingClientRect().top-180));await hold(5500);return;}
   const retry=page.getByTestId('workflow-error').getByRole('button',{name:'Retry',exact:true});
   if(attempt===2&&await page.locator('.workflow').getAttribute('aria-busy')==='true'){}
   else if(attempt===2&&await retry.isVisible())await click(retry);
   else if(attempt===1)await click(page.getByRole('button',{name:scene==='deposit'?'Deposit privately':scene==='payment'?'Prove and pay':'Scan memo board',exact:true}));
   else throw new Error('ORIGINAL_OPERATION_RETRY_UNAVAILABLE');
   await hold(200);
   const workflow=page.locator('.workflow');
   const deadline=Date.now()+600000;
   while(await workflow.getAttribute('aria-busy')==='true'){
    if(Date.now()>deadline)throw new Error('FILMING_OPERATION_TIMEOUT');
    const modal=page.getByRole('dialog',{name:'Open a transaction window',exact:true});
    if(await modal.isVisible())await click(modal.getByRole('button',{name:'Open window and continue',exact:true}));
    await hold(500);
   }
   if(await page.getByTestId('workflow-error').isVisible())throw new Error('UI_OPERATION_FAILED');
   const snapshot=await page.evaluate(()=>window.quaestorM6.snapshot());
   if(scene==='deposit'&&!snapshot.operations.some(o=>o.id.startsWith('deposit-')&&o.receipt?.status==='success'))throw new Error('DEPOSIT_RECEIPT_REQUIRED');
   if(scene==='payment'){
    const outgoing=snapshot.payments.find(p=>p.direction==='OUT'&&!previous.has(p.commitment));
    if(!outgoing)throw new Error('NEW_PAYMENT_REQUIRED');
    writeFileSync('.accounts/v1b-payment.json',JSON.stringify({commitment:outgoing.commitment}));
   }
   if(scene==='supplier'){
    const target=JSON.parse(readFileSync('.accounts/v1b-payment.json')).commitment;
    if(!snapshot.payments.some(p=>p.direction==='IN'&&p.commitment===target))throw new Error('EXACT_SUPPLIER_RECEIVE_REQUIRED');
    await page.getByTitle(target,{exact:true}).first().evaluate(element=>element.closest('article').scrollIntoView({block:'center'}));
   }
   writeFileSync(`.accounts/v1b-${operationScene}-snapshot.json`,JSON.stringify(snapshot));
   await hold(4500);
  });
  const timing=JSON.parse(readFileSync(`video/capture/frames/${name}/timing.json`));
  manifest[operationScene]={...manifest[operationScene],status:'CAPTURED',healthyProbe:probe,scenes:[name],duration:timing.duration};save();break;
 }catch(error){manifest[operationScene].attempts.push({attempt,healthyProbe:probe,error:String(error).slice(0,400)});save();}
}
console.log(operationScene+': '+manifest[operationScene].status);
if(scene==='supplier'&&manifest.receive.status==='CAPTURED'){const fixture=JSON.parse(readFileSync('.accounts/m7b-browser/fixtures.json'));await saveLiveBackup(page,fixture.password,resolve('.accounts/v1b-supplier1-complete.json'));console.log('UPDATED_SUPPLIER_BACKUP_SAVED_UNRECORDED');}
if(['business','supplier'].includes(scene))await context.close();
process.exit();
