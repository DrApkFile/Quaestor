import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const scenes=[['landing',5],['activation',20],['deposit',43],['payment',58],['business',73],['auditor',90],['attacks',110],['public',123],['end',134]];
const run=args=>{const result=spawnSync('ffmpeg',args,{stdio:'inherit'});if(result.status!==0)throw new Error('FINAL_STILL_FAILED');};
for(const [id,time] of scenes)run(['-y','-ss',String(time),'-i','video/out/quaestor-screen.mp4','-frames:v','1','-update','1',`video/out/stills/${id}.png`]);
writeFileSync('video/out/stills/final.txt',scenes.map(([id])=>`file '${id}.png'`).join('\n'));
run(['-y','-f','concat','-safe','0','-i','video/out/stills/final.txt','-vf','scale=480:270,tile=3x3','-frames:v','1','-update','1','video/out/stills/final-contact-sheet.jpg']);
console.log('FINAL_SCENE_STILLS 9 decoded busy moments');
