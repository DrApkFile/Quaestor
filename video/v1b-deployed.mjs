import { readFileSync,writeFileSync,readdirSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
const origin='https://use-quaestor.vercel.app';
const local=readFileSync('apps/web/dist/index.html','utf8').match(/src="([^"]+\.js)"/)[1];
const markerName=readdirSync('apps/web/dist/assets').find(name=>name.startsWith('App-')&&name.endsWith('.js')&&readFileSync('apps/web/dist/assets/'+name,'utf8').includes('QoreChain testnet is slow to respond, retrying'));
if(!markerName)throw new Error('LOCAL_RETRY_BUNDLE_REQUIRED');
const markerPath='/assets/'+markerName;
const markerCode=readFileSync('apps/web/dist'+markerPath,'utf8');
for(let i=0;i<60;i++){
 try {
  const response=await fetch(origin+'/app?build=v1b-'+i,{cache:'no-store',signal:AbortSignal.timeout(15000)});
  const html=await response.text();
  const entry=html.match(/src="([^"]+\.js)"/)?.[1];
  if(entry===local){
   const code=await(await fetch(origin+markerPath,{cache:'no-store'})).text();
   const marker=code===markerCode&&code.includes('QoreChain testnet is slow to respond, retrying');
   if(!marker)throw new Error('RETRY_MARKER_MISSING');
   writeFileSync('/tmp/quaestor-v1b-deployed.json',JSON.stringify({origin,entry,markerPath,marker,at:new Date().toISOString()}));
   console.log('DEPLOYED '+entry);process.exit();
  }
 }catch(error){console.log(String(error).slice(0,200));}
 await sleep(10000);
}
throw new Error('DEPLOYMENT_NOT_OBSERVED');
