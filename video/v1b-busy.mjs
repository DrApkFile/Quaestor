import { chromium } from '@playwright/test';
import { readFileSync,mkdirSync } from 'node:fs';
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1920,height:1080}});
mkdirSync('video/out/stills',{recursive:true});
for(const [id,start,duration] of JSON.parse(readFileSync('video/capture/v1b-schedule.json'))){
 await page.goto(`http://localhost:9432/render-scenes/${id}.html`);
 await page.waitForFunction(()=>window.__timelines&&Object.keys(window.__timelines).length>=2,{timeout:30000});
 await page.evaluate(t=>{for(const timeline of Object.values(window.__timelines))timeline.seek(t);},duration*.65);
 await page.screenshot({path:`video/out/stills/${id}.png`});
}
await browser.close();
