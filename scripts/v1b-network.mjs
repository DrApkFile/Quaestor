import { readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
const root = new URL('../', import.meta.url);
const config = JSON.parse(readFileSync(new URL('config/m5.json', root)));
const { toFunctionSelector } = await import('../packages/chain/node_modules/viem/_esm/index.js');
const selector = toFunctionSelector('books(bytes32)').slice(2);
const filming = process.argv.includes('--live');
const rounds = filming ? 1080 : 90;
const output = filming ? '.accounts/v1b-network-live.json' : 'evidence/v1b-network.json';
const origin = 'https://use-quaestor.vercel.app';
const report = { command: filming ? 'pnpm evidence --v1b-network-live' : 'pnpm evidence --v1b-network', startedAt: new Date().toISOString(), durationSeconds: rounds * 10, intervalSeconds: 10, samples: [], errors: 0, requests: 0, errorRate: 0, complete: false };
async function probe(name, url, body) {
  const started = Date.now();
  try {
    const response = await fetch(url, { ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(9000) });
    const value = await response.json();
    if (!response.ok || value.error) throw new Error(JSON.stringify({ status: response.status, error: value.error }));
    return { name, ok: true, milliseconds: Date.now() - started, ...(name === 'eth_blockNumber' ? { block: value.result } : {}) };
  } catch (error) { return { name, ok: false, milliseconds: Date.now() - started, error: String(error).slice(0, 1200) }; }
}
const rpc = (method, params) => probe(method, config.chain.evmRpc, { jsonrpc: '2.0', id: 1, method, params });
const started = Date.now();
let block = '0xa966fc';
for (let round = 0; round < rounds; round++) {
  const samples = await Promise.all([
    rpc('eth_blockNumber', []), rpc('eth_getBlockByNumber', ['latest', false]),
    rpc('eth_getLogs', [{ address: config.chain.pool, fromBlock: '0x' + (BigInt(block) - 2n).toString(16), toBlock: block }]),
    rpc('eth_call', [{ to: config.books.address, data: '0x' + selector + config.demo.honest.slice(2) }, 'latest']),
    probe('relay-rest', origin + '/api/qore/rest/qorechain/pqc/v1/protocol_features'),
    probe('relay-consensus', origin + '/api/qore/rpc', { jsonrpc: '2.0', id: 1, method: 'status', params: {} }),
  ]);
  block = samples[0].block || block;
  report.samples.push({ at: new Date().toISOString(), results: samples });
  report.requests += samples.length;
  report.errors += samples.filter(s => !s.ok).length;
  report.errorRate = report.errors / report.requests;
  report.complete = round === rounds - 1;
  writeFileSync(new URL(output, root), JSON.stringify(report, null, 2) + '\n');
  console.log(`round=${round + 1} errors=${report.errors}/${report.requests}`);
  await sleep(Math.max(0, started + (round + 1) * 10000 - Date.now()));
}
