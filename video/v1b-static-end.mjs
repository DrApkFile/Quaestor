import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, renameSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { spawnSync } from 'node:child_process';
const root=resolve('video');
const composition=readFileSync(root+'/compositions/end.html','utf8').replace(/^<template>/,'').replace(/<\/template>$/,'');
const server=createServer((req,res)=>{
 try {
  if(req.url==='/end.html'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><html><head><meta charset="utf-8"><script src="assets/gsap.min.js"></script></head><body style="margin:0">${composition}</body></html>`);return;}
  const file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
  if(!file.startsWith(root+'/')){res.writeHead(403);res.end();return;}
  res.setHeader('Content-Type',({'.js':'text/javascript','.png':'image/png','.ttf':'font/ttf'})[extname(file)]??'application/octet-stream');res.end(readFileSync(file));
 }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(9433,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1920,height:1080}});
await page.goto('http://127.0.0.1:9433/end.html');
await page.evaluate(()=>document.fonts.ready);
await page.locator('img').evaluate(img=>img.decode());
mkdirSync(root+'/out/stills',{recursive:true});
await page.screenshot({path:root+'/out/stills/end.png'});
await browser.close();server.close();
console.log('STATIC_END_STILL_READY');
if(process.argv.includes('--still-only'))process.exit();
const result=spawnSync('ffmpeg',['-y','-loop','1','-i',root+'/out/stills/end.png','-t','12','-r','30','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-threads','2',root+'/out/end.tmp.mp4'],{stdio:'inherit'});
if(result.status!==0)throw new Error('STATIC_END_ENCODE_FAILED');
renameSync(root+'/out/end.tmp.mp4',root+'/out/end.mp4');
console.log('STATIC_END_RENDERED_FROM_HYPERFRAMES_COMPOSITION');
