import { chromium } from '@playwright/test';
import { setTimeout as sleep } from 'node:timers/promises';
const browser=await chromium.connectOverCDP('http://localhost:9322');
const page=browser.contexts().flatMap(c=>c.pages()).find(p=>p.url().includes('view=auditor'));
if(!page)throw new Error('AUDITOR_PAGE_REQUIRED');
const session=await page.context().newCDPSession(page);
await session.send('Network.enable');
const counts={},requests=new Map(),errors=[];
session.on('Network.requestWillBeSent',event=>{
 if(!event.request.url.includes('qore.host')&&!event.request.url.includes('/api/qore/'))return;
 let method=event.request.method;
 try{method=JSON.parse(event.request.postData??'{}').method??method;}catch{}
 requests.set(event.requestId,{method,at:Date.now()});counts[method]=(counts[method]??0)+1;
});
session.on('Network.loadingFinished',event=>{
 const request=requests.get(event.requestId);
 if(!request)return;
 if(event.encodedDataLength<4096)void session.send('Network.getResponseBody',{requestId:event.requestId}).then(({body})=>{try{const value=JSON.parse(body);if(value.error)errors.push({method:request.method,code:value.error.code,message:String(value.error.message).slice(0,600)});}catch{}}).catch(()=>{});
 requests.delete(event.requestId);
});
for(let i=0;i<6;i++){await sleep(10000);console.log(JSON.stringify({counts,inFlight:[...requests.values()].map(r=>({method:r.method,seconds:(Date.now()-r.at)/1000})),errors}));}
await session.detach();process.exit();
