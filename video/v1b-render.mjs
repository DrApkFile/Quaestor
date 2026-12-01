import { sourceTime, tailFor } from './v1b-time.mjs';
import { chromium } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { mkdirSync,readFileSync,writeFileSync,renameSync,existsSync } from 'node:fs';
process.env.HYPERFRAMES_BROWSER_PATH ??= chromium.executablePath();
const run=(cmd,args)=>{const r=spawnSync(cmd,args,{stdio:'inherit', ...(cmd==='node'?{cwd:'video'}:{})});if(r.status!==0)throw new Error(cmd+' failed '+r.status);};
if(process.argv.includes('--end-only')){const result=spawnSync(process.execPath,['video/v1b-static-end.mjs'],{stdio:'inherit'});if(result.status!==0)throw new Error('STATIC_END_FAILED');process.exit();}
const schedule=JSON.parse(readFileSync('video/capture/v1b-schedule.json'));
const manifest=existsSync('video/capture/v1b-manifest.json')?JSON.parse(readFileSync('video/capture/v1b-manifest.json')):{};
mkdirSync('video/out/stills',{recursive:true});
for(const [id,start,duration] of schedule) {
 if(process.argv.includes('--end-only')&&id!=='end')continue;
 if(id==='end'){if(!process.argv.includes('--prepare')&&!existsSync('video/out/end.mp4'))throw new Error('RENDER_STATIC_END_FIRST');continue;}
 const source=manifest[id];
 if(source?.status==='CAPTURED') {
  const files=[];
  for(const scene of source.scenes){
   const folder=`video/capture/frames/${scene}`;
   const timing=JSON.parse(readFileSync(folder+'/timing.json'));
   timing.frames.forEach((frame,i)=>{files.push(`file '${process.cwd()}/${folder}/${frame.file}'\nduration ${Math.max(.001,(sourceTime(timing.frames[i+1]?.timestamp??timing.duration,source.duration,duration,tailFor(id))-sourceTime(frame.timestamp,source.duration,duration,tailFor(id))+(i===0?sourceTime(frame.timestamp,source.duration,duration,tailFor(id)):0)))}`);});
  }
  files.push(files.at(-1).split('\n')[0]);
  const list=`video/out/${id}-frames.txt`;writeFileSync(list,files.join('\n'));
  run('ffmpeg',['-y','-f','concat','-safe','0','-i',list,'-vf','fps=30,scale=1920:1080','-t',String(duration),'-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p',`video/assets/footage/${id}.tmp.mp4`]);
  renameSync(`video/assets/footage/${id}.tmp.mp4`,`video/assets/footage/${id}.mp4`);
 }
 if(process.argv.includes('--prepare'))continue;
 run('node',['/home/kingghidorah/.agents/skills/hyperframes/scripts/plugin-cli.mjs','--cli-version','0.10.6','render','--composition',`render-scenes/${id}.html`,'--output',`out/${id}.tmp.mp4`,'--fps','30','--workers','1','--low-memory-mode','--no-wait']);
 renameSync(`video/out/${id}.tmp.mp4`,`video/out/${id}.mp4`);
 run('ffmpeg',['-y','-ss',String(duration*.65),'-i',`video/out/${id}.mp4`,'-frames:v','1',`video/out/stills/${id}.png`]);
}
if(process.argv.includes('--end-only')||process.argv.includes('--prepare'))process.exit();
for(const [id] of schedule){run('ffmpeg',['-y','-i',`video/out/${id}.mp4`,'-an','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-r','30','-video_track_timescale','15360','-threads','2',`video/out/${id}.normalized.tmp.mp4`]);renameSync(`video/out/${id}.normalized.tmp.mp4`,`video/out/${id}.mp4`);}
writeFileSync('video/out/scenes.txt',schedule.map(([id])=>`file '${id}.mp4'`).join('\n'));
run('ffmpeg',['-y','-f','concat','-safe','0','-i','video/out/scenes.txt','-c','copy','video/out/joined.tmp.mp4']);
renameSync('video/out/joined.tmp.mp4','video/out/joined.mp4');
run('ffmpeg',['-y','-f','lavfi','-i','sine=frequency=1200:duration=0.045:sample_rate=48000','-af','afade=t=out:st=0:d=0.045,volume=0.25','video/assets/click.wav']);
const clicks=JSON.parse(readFileSync('video/capture/clicks.json'));
const times=schedule.flatMap(([id,start,duration])=>(manifest[id]?.status==='CAPTURED'?clicks.filter(c=>manifest[id].scenes.includes(c.scene)).map(c=>start+sourceTime(c.timestamp,manifest[id].duration,duration,tailFor(id))):[]));
const args=['-y','-i','video/out/joined.mp4','-stream_loop','-1','-i','assets/music.mp3'];
const filters=['[1:a]volume=0.1,afade=t=in:st=0:d=2,afade=t=out:st=137:d=3[bed]'];
if(times.length){args.push('-i','video/assets/click.wav');filters.push(`[2:a]asplit=${times.length}${times.map((_,i)=>`[c${i}]`).join('')}`);times.forEach((t,i)=>filters.push(`[c${i}]adelay=${Math.round(t*1000)}|${Math.round(t*1000)}[d${i}]`));}
filters.push(`[bed]${times.map((_,i)=>`[d${i}]`).join('')}amix=inputs=${times.length+1}:normalize=0[a]`);
args.push('-filter_complex',filters.join(';'),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-ar','48000','-t','140','-movflags','+faststart','video/out/quaestor-screen.tmp.mp4');
run('ffmpeg',args);renameSync('video/out/quaestor-screen.tmp.mp4','video/out/quaestor-screen.mp4');
