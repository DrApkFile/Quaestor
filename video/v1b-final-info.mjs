import { spawnSync } from 'node:child_process';
const file='video/out/quaestor-screen.mp4';
const result=spawnSync('ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',file],{encoding:'utf8'});
if(result.status!==0)throw new Error('FINAL_PROBE_FAILED');
const info=JSON.parse(result.stdout);
const video=info.streams.find(s=>s.codec_type==='video');
if(video.width!==1920||video.height!==1080||video.r_frame_rate!=='30/1'||Number(video.nb_read_frames)!==4200||Number(info.format.duration)!==140)throw new Error('FINAL_SETTINGS_MISMATCH');
if(!info.streams.some(s=>s.codec_type==='audio'))throw new Error('AUDIO_REQUIRED');
console.log('FINAL_VIDEO 1920x1080 30fps 4200frames 140seconds audio=yes');
