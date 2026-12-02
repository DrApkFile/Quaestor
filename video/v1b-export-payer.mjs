import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { saveLiveBackup } from './v1b-backup.mjs';
const browser=await chromium.connectOverCDP('http://localhost:9322');
const page=browser.contexts()[0].pages()[0];
if(await page.evaluate(()=>window.quaestorM6?.snapshot().address)!=='qor1gumuhsxa3r3t9f6e5pxc4dz5nqujtrfpaq0w4f')throw new Error('PAYER_ADDRESS_MISMATCH');
await saveLiveBackup(page,JSON.parse(readFileSync('.accounts/v1/session.json')).password,resolve('.accounts/v1b-payer-complete.json'));
console.log('UPDATED_PAYER_BACKUP_SAVED_UNRECORDED');process.exit();
