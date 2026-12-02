import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const path='video/capture/v1b-manifest.json';
const manifest=JSON.parse(readFileSync(path));
if(manifest.activation?.status==='CAPTURED'&&!manifest.activation.joined){
 const source=manifest.activation,scene=source.scenes[0];
 const folder=`video/capture/frames/${scene}`;
 const timing=JSON.parse(readFileSync(folder+'/timing.json'));
 const markers=existsSync(folder+'/markers.json')?JSON.parse(readFileSync(folder+'/markers.json')):[];
 const card=markers.find(marker=>marker.name==='CARD_PUBLICATION')??markers.find(marker=>marker.name==='CARD_CONFIRMATION');
 if(!card)throw new Error('REAL_CARD_PUBLICATION_MARKER_REQUIRED');
 const original=JSON.parse(readFileSync('video/capture/frames/activation/timing.json'));
 const first=original.frames[0].timestamp;
 const resumedStart=Math.max(0,card.timestamp-.5);
 manifest.activation={...source,scenes:['activation',scene],duration:60-first+timing.duration-resumedStart,joined:true,retryCut:6,parts:[{scene:'activation',in:first,out:60,target:6,head:1,tail:2},{scene,in:resumedStart,out:timing.duration,target:12,head:1,tail:6}],joinIncludesPublication:source.publicationCapture!==false,originalRegistrationSource:'Builder-authorized real V1 first two stages; no diagnostic stills.'};
}
if(manifest.payment?.status==='CAPTURED'&&manifest.receive?.status==='CAPTURED'&&!manifest.payment.joined){
 const payment=manifest.payment,receive=manifest.receive;
 manifest.payment={...payment,joined:true,contextCut:7,scenes:[...payment.scenes,...receive.scenes],duration:payment.duration+receive.duration,parts:[{scene:payment.scenes[0],in:0,out:payment.duration,target:7,head:1,tail:4},{scene:receive.scenes[0],in:0,out:receive.duration,target:7,head:1,tail:4}]};
}
if(manifest.payment?.status==='CAPTURED'&&manifest.receive?.status!=='CAPTURED')manifest.payment={...manifest.payment,payerCapture:manifest.payment,status:'PENDING',reason:'SUPPLIER_RECEIVE_NOT_CAPTURED'};
writeFileSync(path,JSON.stringify(manifest,null,2)+'\n');
console.log('REAL_CAPTURE_JOINS_PREPARED');
