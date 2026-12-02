import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { decryptVault } from '../apps/web/src/vault.ts';
import { accountSealKeys } from '../packages/chain/src/tickets/sealKeys.ts';
process.chdir(new URL('../',import.meta.url).pathname);
const require=createRequire(new URL('../packages/chain/package.json',import.meta.url));
const {deriveUnifiedAccount}=await import(require.resolve('@qorechain/sdk'));
const fixture=z.object({password:z.string(),roles:z.record(z.object({backup:z.string(),address:z.string()}).passthrough())}).passthrough().parse(JSON.parse(readFileSync('.accounts/m7b-browser/fixtures.json')));
const session=z.object({password:z.string()}).passthrough().parse(JSON.parse(readFileSync('.accounts/v1/session.json')));
const choose=(preferred,fallback)=>existsSync(preferred)?preferred:fallback;
const sources=[
 {role:'payer',path:choose('.accounts/v1b-payer-complete.json','.accounts/v1/backup.json'),password:session.password,address:'qor1gumuhsxa3r3t9f6e5pxc4dz5nqujtrfpaq0w4f'},
 {role:'business',path:'.accounts/m7b-browser/business-complete.json',password:fixture.password,address:fixture.roles.business.address},
 {role:'supplier1',path:choose('.accounts/v1b-supplier1-complete.json',fixture.roles.supplier1.backup),password:fixture.password,address:'qor1uz3zu3883m06vcguymnkxema9uantwxn8dmmw2'},
];
const values=new Set();
function remember(value){
 if(typeof value!=='string'||value.length<=20)return;
 values.add(value);
 if(/^(?:0x)?[a-fA-F0-9]+$/.test(value)&&value.replace(/^0x/,'').length%2===0){
  const hex=value.replace(/^0x/,'');values.add(hex);values.add('0x'+hex);values.add(Buffer.from(hex,'hex').toString('base64'));
  if(hex.length===64)values.add(BigInt('0x'+hex).toString());
 }
}
function collect(value){
 if(Array.isArray(value)){for(const item of value)collect(item);return;}
 if(!value||typeof value!=='object')return;
 for(const [name,item] of Object.entries(value)){
  if(typeof item==='string'&&(/secret|mnemonic|password/i.test(name)||['key','epochKey'].includes(name)))remember(item);
  collect(item);
 }
}
for(const source of sources){
 const payload=await decryptVault(JSON.parse(readFileSync(source.path)),source.password);
 const account=await deriveUnifiedAccount(payload.mnemonic,0);
 if(account.cosmos!==source.address)throw new Error('SCAN_ACCOUNT_MISMATCH');
 const seal=accountSealKeys(account);
 for(const value of [source.password,payload.mnemonic,account.privateKey])remember(value);
 for(const bytes of [account.pqc.secretKey,seal.seed,seal.mlkemSecretKey,seal.x25519SecretKey]){
  remember(Buffer.from(bytes).toString('hex'));remember(Buffer.from(bytes).toString('base64'));remember(JSON.stringify(Array.from(bytes)));remember(JSON.stringify(bytes));
 }
 const raw=createHash('sha3-256').update('quaestor:private-store:v1').update(account.pqc.secretKey).digest();
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);raw.fill(0);
 for(const record of payload.journal?.records??[]){
  if(!record.key.startsWith(account.cosmos+':'))continue;
  const envelope=z.object({nonce:z.string(),ciphertext:z.string()}).strict().parse(record.value);
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:Buffer.from(envelope.nonce,'base64'),additionalData:new TextEncoder().encode(record.key)},key,Buffer.from(envelope.ciphertext,'base64'));
  collect(JSON.parse(new TextDecoder().decode(bytes)));
 }
}
mkdirSync('.accounts/v1b-scan',{recursive:true,mode:0o700});
writeFileSync('.accounts/v1b-scan/scan-secrets.json',JSON.stringify([...values]),{mode:0o600});
console.log('V1B known-secret values collected for three existing accounts; values excluded.');
