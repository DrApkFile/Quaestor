import { spawnSync } from 'node:child_process';
const root = new URL('../', import.meta.url);
const mode = process.argv[2]?.replace('--v1b-', '');
if (!['network', 'network-live', 'judge-path', 'video-secret-scan', 'narrated-video'].includes(mode ?? ''))
  throw new Error('V1B_MODE_REQUIRED');
if (
  (mode === 'video-secret-scan' || mode === 'narrated-video') &&
  process.env['QUAESTOR_V1B_SEED_SCAN_CACHE'] !== '1'
) {
  const collected = spawnSync('pnpm', ['-C', 'packages/chain', 'exec', 'tsx', '../../video/v1b-collect-secrets.mjs'], {
    cwd: root,
    stdio: 'inherit',
  });
  if (collected.status !== 0) throw new Error('V1B_SECRET_COLLECTION_FAILED');
}
const command =
  mode === 'network' || mode === 'network-live'
    ? ['node', 'scripts/v1b-network.mjs', ...(mode === 'network-live' ? ['--live'] : [])]
    : mode === 'judge-path'
      ? ['node', 'video/v1b-judge.mjs']
      : ['.accounts/m8-ocr/bin/python', mode === 'narrated-video' ? 'video/narration-scan.py' : 'video/v1b-scan.py'];
const [binary, ...args] = command;
if (!binary) throw new Error('V1B_COMMAND_REQUIRED');
const result = spawnSync(binary, args, { cwd: root, stdio: 'inherit' });
if (result.status !== 0) throw new Error('V1B_EVIDENCE_FAILED');
