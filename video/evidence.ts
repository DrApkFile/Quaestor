import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
const root = new URL('../', import.meta.url).pathname;
for (const [command, args] of [
  ['pnpm', ['-C', 'packages/chain', 'exec', 'tsx', '../../video/collect-secrets.mjs']],
  ['.accounts/m8-ocr/bin/python', ['video/scan.py']],
] as const) {
  const result = spawnSync(command, [...args], { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) throw new Error('V1_SECRET_SCAN_FAILED');
}
const observations = z
  .array(z.object({ url: z.string().url(), text: z.string() }).strict())
  .parse(JSON.parse(readFileSync(`${root}.accounts/v1/observations.json`, 'utf8')) as unknown);
const report = {
  command: 'pnpm evidence --v1-video',
  status: 'INCOMPLETE',
  reason: 'LIVE_UI_REQUIRED_RESULTS_NOT_REACHED',
  origin: 'https://use-quaestor.vercel.app',
  account: 'qor1gumuhsxa3r3t9f6e5pxc4dz5nqujtrfpaq0w4f',
  funding: 'Builder confirmed manual faucet success; app showed 100 QOR.',
  rpcErrorObserved: readFileSync('/tmp/quaestor-live-network.log', 'utf8').trim(),
  views: observations.map(({ url, text }) => ({
    url,
    connectionError: /could not be|could not be reached/.test(text),
    ready: text.includes('Ready for private payments'),
  })),
  outputProduced: false,
};
writeFileSync(`${root}evidence/v1-video.json`, JSON.stringify(report, null, 2) + '\n');
console.log('V1 INCOMPLETE: no final video; partial frame scan recorded separately.');
