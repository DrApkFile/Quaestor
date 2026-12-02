import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { partsFor, clickTime } from './v1b-time.mjs';

const folder = 'video/out/narrated';
const alignment = JSON.parse(readFileSync('video/narration-edit.json'));
const sections = alignment.sections;
const ratio = alignment.presenterSlowdown;
const mapTime = time => {
  const section = sections.find(s => time < s.end) ?? sections.at(-1);
  return section.outputStart + (time - section.start) * (section.outputEnd - section.outputStart) / (section.end - section.start);
};
const run = args => {
  const result = spawnSync('ffmpeg', args, { stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`FFMPEG_FAILED_${result.status}`);
};
let timing = '140';
for (const s of sections.toReversed()) {
  const rate = (s.outputEnd - s.outputStart) / (s.end - s.start);
  timing = `if(lt(T,${s.end}),${s.outputStart}+(T-${s.start})*${rate},${timing})`;
}
const filters = [
  `[0:v]setpts='(${timing})/TB',fps=30,drawbox=x=1606:y=174:w=272:h=358:color=0xe3ecd8:t=fill[screen]`,
  `[1:v]setpts=(PTS-STARTPTS)*${ratio},fps=30,crop=720:960:0:100,scale=260:346,setsar=1,eq=brightness=0.035:gamma=1.15,tpad=stop_mode=clone:stop_duration=1,trim=duration=140[presenter]`,
  `[screen][presenter]overlay=x=1612:y=180:shortest=1,ass=video/narration.ass:fontsdir=video/assets/fonts[visual]`,
];
const previewIndex = process.argv.indexOf('--preview');
if (previewIndex !== -1) {
  const seconds = Number(process.argv[previewIndex + 1]);
  const section = sections.find(s => seconds < s.outputEnd) ?? sections.at(-1);
  const sourceTime = section.start + (seconds - section.outputStart) * (section.end - section.start) / (section.outputEnd - section.outputStart);
  mkdirSync(`${folder}/stills`, { recursive: true });
  const preview = [
    `[0:v]setpts=PTS-STARTPTS+${seconds}/TB,drawbox=x=1606:y=174:w=272:h=358:color=0xe3ecd8:t=fill[screen]`,
    `[1:v]setpts=PTS-STARTPTS+${seconds}/TB,crop=720:960:0:100,scale=260:346,setsar=1,eq=brightness=0.035:gamma=1.15[presenter]`,
    `[screen][presenter]overlay=1612:180,ass=video/narration.ass:fontsdir=video/assets/fonts[visual]`,
  ];
  run(['-y', '-filter_complex_threads', '2', '-ss', String(sourceTime), '-i', 'video/out/joined.mp4', '-ss', String(seconds / ratio), '-i', 'video/out/mine.mp4', '-filter_complex', preview.join(';'), '-map', '[visual]', '-frames:v', '1', '-threads', '2', `${folder}/stills/${seconds}.jpg`]);
  process.exit();
}
const clicks = JSON.parse(readFileSync('video/capture/clicks.json'));
const manifest = JSON.parse(readFileSync('video/capture/v1b-manifest.json'));
const clickTimes = sections.flatMap(s => manifest[s.id]?.status === 'CAPTURED'
  ? clicks.map(c => clickTime(c, partsFor(manifest[s.id], s.end - s.start, s.id))).filter(t => t !== undefined).map(t => mapTime(s.start + t)) : []);
const args = ['-y', '-filter_complex_threads', '2', '-i', 'video/out/joined.mp4', '-i', 'video/out/mine.mp4', '-i', `${folder}/voice-clean.wav`, '-stream_loop', '-1', '-i', 'assets/music.mp3'];
filters.push(`[2:a]atempo=${1 / ratio},apad,atrim=duration=140,asplit=2[voice][control]`);
filters.push('[3:a]volume=0.07,equalizer=f=2200:t=o:w=2:g=-7,afade=t=in:st=0:d=2,afade=t=out:st=137:d=3[bed]');
filters.push('[bed][control]sidechaincompress=threshold=0.035:ratio=5:attack=35:release=400:makeup=1[ducked]');
if (clickTimes.length) {
  args.push('-i', 'video/assets/click.wav');
  filters.push(`[4:a]volume=0.30,asplit=${clickTimes.length}${clickTimes.map((_, i) => `[c${i}]`).join('')}`);
  clickTimes.forEach((t, i) => filters.push(`[c${i}]adelay=${Math.round(t * 1000)}:all=1[d${i}]`));
}
filters.push(`[voice][ducked]${clickTimes.map((_, i) => `[d${i}]`).join('')}amix=inputs=${clickTimes.length + 2}:normalize=0,alimiter=limit=0.84:level=false:latency=true[audio]`);
writeFileSync(`${folder}/filtergraph.txt`, filters.join(';\n'));
writeFileSync(`${folder}/edit.json`, JSON.stringify({ screenSource: 'video/out/joined.mp4', presenterSource: 'video/out/mine.mp4', sections, presenterSlowdown: ratio, clickTimes, mix: { voiceTargetLufs: -16, musicGain: 0.07, spectralDipHz: 2200, spectralDipDb: -7, duckRatio: 5 } }, null, 2));
args.push('-filter_complex', filters.join(';'), '-map', '[visual]', '-map', '[audio]', '-t', '140', '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-threads', '2', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', 'video/out/quaestor-final.tmp.mp4');
run(args);
renameSync('video/out/quaestor-final.tmp.mp4', 'video/out/quaestor-final.mp4');
console.log('NARRATED_FINAL_READY video/out/quaestor-final.mp4');
