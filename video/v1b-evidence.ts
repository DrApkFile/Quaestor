import { spawnSync } from 'node:child_process';
const root = new URL('../', import.meta.url);
const mode = process.argv[2]?.replace('--v1b-', '');
if (!['network', 'network-live', 'judge-path', 'video-secret-scan'].includes(mode ?? ''))
  throw new Error('V1B_MODE_REQUIRED');
const command =
  mode === 'network' || mode === 'network-live'
    ? ['node', 'scripts/v1b-network.mjs', ...(mode === 'network-live' ? ['--live'] : [])]
    : mode === 'judge-path'
      ? ['node', 'video/v1b-judge.mjs']
      : ['.accounts/m8-ocr/bin/python', 'video/v1b-scan.py'];
const result = spawnSync(command[0]!, command.slice(1), { cwd: root, stdio: 'inherit' });
if (result.status !== 0) throw new Error('V1B_EVIDENCE_FAILED');
