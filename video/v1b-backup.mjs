import { expect } from '@playwright/test';
import { mkdirSync,readFileSync,copyFileSync,chmodSync,existsSync } from 'node:fs';
import { resolve,dirname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
export async function saveLiveBackup(page,password,path){
 await page.getByRole('button',{name:'Account',exact:true}).click();
 await page.getByLabel('Backup passphrase',{exact:true}).fill(password);
 const button=page.getByRole('button',{name:'Download backup',exact:true});
 await expect(button).toBeEnabled({timeout:600000});
 const browser=page.context().browser();
 if(!browser)throw new Error('BACKUP_BROWSER_REQUIRED');
 const session=await browser.newBrowserCDPSession(),target=await page.context().newCDPSession(page);
 const {targetInfo}=await target.send('Target.getTargetInfo');
 const {frameTree}=await target.send('Page.getFrameTree');
 const downloadPath=resolve('.accounts/tmp/v1b-downloads');
 mkdirSync(downloadPath,{recursive:true,mode:0o700});
 const context=targetInfo.browserContextId?{browserContextId:targetInfo.browserContextId}:{};
 const states=new Map();let guid;
 session.on('Browser.downloadWillBegin',event=>{if(event.frameId===frameTree.frame.id)guid=event.guid;});
 session.on('Browser.downloadProgress',event=>states.set(event.guid,event));
 try{
  await session.send('Browser.setDownloadBehavior',{behavior:'allowAndName',downloadPath,eventsEnabled:true,...context});
  await button.click();
  const deadline=Date.now()+180000;
  while(Date.now()<deadline){
   const state=guid?states.get(guid):undefined;
   if(state?.state==='canceled')throw new Error('BACKUP_DOWNLOAD_CANCELED');
   if(state?.state==='completed'){
    const file=state.filePath??resolve(downloadPath,guid);
    if(!existsSync(file)){await sleep(100);continue;}
    const envelope=JSON.parse(readFileSync(file));
    if(envelope.v!==1||envelope.network!=='qorechain-diana'||typeof envelope.ciphertext!=='string')throw new Error('ENCRYPTED_BACKUP_REQUIRED');
    mkdirSync(dirname(path),{recursive:true,mode:0o700});copyFileSync(file,path);chmodSync(path,0o600);return;
   }
   await sleep(100);
  }
  throw new Error('BACKUP_DOWNLOAD_TIMEOUT');
 }finally{await target.detach();await session.detach();}
}
