import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
export async function healthyProbe(timeout = 120000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    try {
      const report = JSON.parse(readFileSync('.accounts/v1b-network-live.json'));
      const latest = report.samples.at(-1);
      if (latest && latest.results.every(result => result.ok) && Date.now() - Date.parse(latest.at) < 30000) return { at: latest.at, healthy: true };
    } catch {}
    await sleep(1000);
  }
  return null;
}
