import { partsFor, clickTime, frameSpans, sampledSpans } from './v1b-time.mjs';
import { chromium } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { mkdirSync,readFileSync,writeFileSync,renameSync,existsSync,statSync } from 'node:fs';
process.env.npm_config_offline ??= 'true';
const chrome=chromium.executablePath();
const shell=chrome.replace(/chromium-(\d+)\/chrome-linux64\/chrome$/, 'chromium_headless_shell-$1/chrome-headless-shell-linux64/chrome-headless-shell');
process.env.HYPERFRAMES_BROWSER_PATH ??= existsSync(shell)?shell:chrome;
const run=(cmd,args)=>{const r=spawnSync(cmd,args,{stdio:'inherit', ...(cmd==='node'?{cwd:'video'}:{})});if(r.status!==0)throw new Error(cmd+' failed '+r.status);};
if(process.argv.includes('--end-only')){const result=spawnSync(process.execPath,['video/v1b-static-end.mjs'],{stdio:'inherit'});if(result.status!==0)throw new Error('STATIC_END_FAILED');process.exit();}
const onlyIndex=process.argv.indexOf('--only');
const only=onlyIndex<0?null:process.argv[onlyIndex+1];
const schedule=JSON.parse(readFileSync('video/capture/v1b-schedule.json'));
const manifest=existsSync('video/capture/v1b-manifest.json')?JSON.parse(readFileSync('video/capture/v1b-manifest.json')):{};
const concatOnly=process.argv.includes('--concat-only');
if(process.argv.includes('--assemble')||concatOnly)for(const id of ['auditor','attacks','public']){
 if(manifest[id]?.status!=='CAPTURED')throw new Error('LIVE_SCENE_REQUIRED: '+id);
 const recorded=`video/capture/frames/${manifest[id].scenes[0]}/timing.json`,rendered=`video/out/${id}.mp4`;
 if(!existsSync(rendered)||statSync(rendered).mtimeMs<statSync(recorded).mtimeMs)throw new Error('FRESH_SCENE_RENDER_REQUIRED: '+id);
}
mkdirSync('video/out/stills',{recursive:true});
for(const [id,start,duration] of schedule) {
 if(process.argv.includes('--assemble')||concatOnly||(only&&id!==only))continue;
 if(process.argv.includes('--end-only')&&id!=='end')continue;
 if(id==='end'){if(!process.argv.includes('--prepare')&&!existsSync('video/out/end.mp4'))throw new Error('RENDER_STATIC_END_FIRST');continue;}
 const source=manifest[id];
 if(source?.status==='CAPTURED' && !process.argv.includes('--prepared')) {
  const files=[];
  for(const part of partsFor(source,duration,id)){
   const scene=part.scene;
   const folder=`video/capture/frames/${scene}`;
   const timing=JSON.parse(readFileSync(folder+'/timing.json'));
   for(const frame of sampledSpans(frameSpans(timing,part)))files.push(`file '${process.cwd()}/${folder}/${frame.file}'\nduration ${frame.duration}`);
  }
  files.push(files.at(-1).split('\n')[0]);
  const list=`video/out/${id}-frames.txt`;writeFileSync(list,files.join('\n'));
  run('ffmpeg',['-y','-f','concat','-safe','0','-i',list,'-vf','fps=30,scale=1920:1080','-t',String(duration),'-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-threads','2',`video/assets/footage/${id}.tmp.mp4`]);
  renameSync(`video/assets/footage/${id}.tmp.mp4`,`video/assets/footage/${id}.mp4`);
 }
 if(process.argv.includes('--prepare'))continue;
 if(source?.status==='CAPTURED'&&!existsSync(`video/assets/footage/${id}.mp4`))throw new Error('PREPARED_FOOTAGE_REQUIRED');
 run('node',['/home/kingghidorah/.agents/skills/hyperframes/scripts/plugin-cli.mjs','--cli-version','0.10.6','render','--composition',`render-scenes/${id}.html`,'--output',`out/${id}.tmp.mp4`,'--fps','30','--workers','2','--low-memory-mode','--no-wait','--no-browser-gpu']);
 renameSync(`video/out/${id}.tmp.mp4`,`video/out/${id}.mp4`);
 run('ffmpeg',['-y','-ss',String(duration*.65),'-i',`video/out/${id}.mp4`,'-frames:v','1',`video/out/stills/${id}.png`]);
}
if(process.argv.includes('--end-only')||process.argv.includes('--prepare')||only)process.exit();
if(!concatOnly)for(const [id] of schedule){run('ffmpeg',['-y','-i',`video/out/${id}.mp4`,'-an','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-r','30','-video_track_timescale','15360','-threads','2',`video/out/${id}.normalized.tmp.mp4`]);renameSync(`video/out/${id}.normalized.tmp.mp4`,`video/out/${id}.mp4`);}
for(const [id,,duration] of schedule){
 const probe=spawnSync('ffprobe',['-v','error','-show_streams','-of','json',`video/out/${id}.mp4`],{encoding:'utf8'});
 if(probe.status!==0)throw new Error('SCENE_PROBE_FAILED: '+id);
 const stream=JSON.parse(probe.stdout).streams.find(value=>value.codec_type==='video');
 if(!stream||stream.codec_name!=='h264'||stream.width!==1920||stream.height!==1080||stream.r_frame_rate!=='30/1'||stream.pix_fmt!=='yuv420p'||stream.time_base!=='1/15360'||Number(stream.nb_frames)!==duration*30)throw new Error('SCENE_SETTINGS_MISMATCH: '+id);
}
writeFileSync('video/out/scenes.txt',schedule.map(([id])=>`file '${id}.mp4'`).join('\n'));
run('ffmpeg',['-y','-f','concat','-safe','0','-i','video/out/scenes.txt','-c','copy','video/out/joined.tmp.mp4']);
renameSync('video/out/joined.tmp.mp4','video/out/joined.mp4');
run('ffmpeg',['-y','-f','lavfi','-i','sine=frequency=1200:duration=0.045:sample_rate=48000','-af','afade=t=out:st=0:d=0.045,volume=0.25','video/assets/click.wav']);
const clicks=JSON.parse(readFileSync('video/capture/clicks.json'));
const times=schedule.flatMap(([id,start,duration])=>manifest[id]?.status==='CAPTURED'?clicks.map(c=>clickTime(c,partsFor(manifest[id],duration,id))).filter(t=>t!==undefined).map(t=>start+t):[]);
const args=['-y','-i','video/out/joined.mp4','-stream_loop','-1','-i','assets/music.mp3'];
const filters=['[1:a]volume=0.1,afade=t=in:st=0:d=2,afade=t=out:st=137:d=3[bed]'];
if(times.length){args.push('-i','video/assets/click.wav');filters.push(`[2:a]asplit=${times.length}${times.map((_,i)=>`[c${i}]`).join('')}`);times.forEach((t,i)=>filters.push(`[c${i}]adelay=${Math.round(t*1000)}|${Math.round(t*1000)}[d${i}]`));}
filters.push(`[bed]${times.map((_,i)=>`[d${i}]`).join('')}amix=inputs=${times.length+1}:normalize=0[a]`);
args.push('-filter_complex',filters.join(';'),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-ar','48000','-t','140','-movflags','+faststart','video/out/quaestor-screen.tmp.mp4');
run('ffmpeg',args);renameSync('video/out/quaestor-screen.tmp.mp4','video/out/quaestor-screen.mp4');
