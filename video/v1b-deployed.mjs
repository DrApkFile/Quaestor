import { readFileSync,writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
const origin='https://use-quaestor.vercel.app';
const local=readFileSync('apps/web/dist/index.html','utf8').match(/src="([^"]+\.js)"/)[1];
for(let i=0;i<60;i++){
 try {
  const response=await fetch(origin+'/app?build=v1b-'+i,{cache:'no-store',signal:AbortSignal.timeout(15000)});
  const html=await response.text();
  const entry=html.match(/src="([^"]+\.js)"/)?.[1];
  if(entry===local){
   const code=await(await fetch(origin+entry,{cache:'no-store'})).text();
   const marker=code.includes('QoreChain testnet is slow to respond, retrying');
   if(!marker)throw new Error('RETRY_MARKER_MISSING');
   writeFileSync('/tmp/quaestor-v1b-deployed.json',JSON.stringify({origin,entry,marker,at:new Date().toISOString()}));
   console.log('DEPLOYED '+entry);process.exit();
  }
 }catch(error){console.log(String(error).slice(0,200));}
 await sleep(10000);
}
throw new Error('DEPLOYMENT_NOT_OBSERVED');
