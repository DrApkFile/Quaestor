import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const git = (...args: string[]) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 16000000 }).trim();
const snapshot = '9aa5ca61b45cd72f1af27d601102e1c51734a6ff';
const files = git('ls-tree', '-r', '--name-only', snapshot).split('\n');
const read = (file: string) => git('show', `${snapshot}:${file}`);
const evidenceFiles = files.filter((file) => file.startsWith('evidence/'));
const failures: string[] = [];
const transactions = new Map<string, string[]>();
const visit = (value: unknown, file: string, path = '') => {
  if (Array.isArray(value)) {
    value.forEach((item: unknown, index) => {
      visit(item, file, `${path}[${String(index)}]`);
    });
  } else if (typeof value === 'object' && value !== null) {
    const record = value as Record<string, unknown>;
    for (const [key, item] of Object.entries(record)) {
      const location = `${path}.${key}`;
      const hasHeight = ['block', 'blockNumber', 'height'].some((name) => record[name] !== undefined);
      const transactionKey = /^(tx|txHash|transactionHash|openTx|closeTx|memoTx|deployTx)$/i.test(key);
      if (
        typeof item === 'string' &&
        /^(?:0x)?[a-f0-9]{64}$/i.test(item) &&
        (transactionKey || (key === 'hash' && hasHeight))
      ) {
        const hash = item.replace(/^0x/i, '').toLowerCase();
        transactions.set(hash, [...(transactions.get(hash) ?? []), `${file}#${location}`]);
      }
      visit(item, file, location);
    }
  }
};
for (const file of evidenceFiles.filter((file) => /\.(json|txt)$/.test(file))) {
  const body = read(file);
  if (file.endsWith('.json')) {
    const value: unknown = JSON.parse(body);
    visit(value, file);
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const record = value as Record<string, unknown>;
      if (['FAILED', 'FAIL', 'UNCONFIRMED', 'REVERTED'].includes(String(record.status)) || record.error !== undefined)
        failures.push(file);
    }
  } else if (/exit=[1-9]|Result: FAILED|FAIL(?:ED)?[: \n]|Error:|ERR_PNPM/.test(body)) failures.push(file);
}
const milestones = new Set<string>();
for (const match of read('docs/MILESTONES.md').matchAll(/^## (M\d+[a-z]?) /gm)) {
  if (match[1]) milestones.add(match[1]);
}
for (const file of evidenceFiles) {
  const match = /^evidence\/(m\d+[a-z])-/.exec(file);
  if (match?.[1]) milestones.add('M' + match[1].slice(1));
}
const checks = read('evidence/m13-checks.txt');
const typescriptTests = [...checks.matchAll(/Tests\s+(\d+) passed/g)].map((match) => Number(match[1]));
const contractTests = [...checks.matchAll(/(\d+) tests passed, 0 failed, 0 skipped/g)].map((match) => Number(match[1]));
const usage = readFileSync(new URL('AI_USAGE.md', root), 'utf8');
const reviewTable = usage.split('## Where review changed the build')[1]?.split('## What the AI got wrong')[0];
if (!reviewTable || typescriptTests.length !== 3 || !contractTests.length) throw new Error('STATS_SOURCE_CHANGED');
const reviewRows = reviewTable.split('\n').filter((line) => line.startsWith('| ') && !line.startsWith('| Finding'));
const commits = git('rev-list', snapshot).split('\n');
const report = {
  command: 'pnpm evidence --m14-ai-usage-stats',
  snapshot,
  scope:
    'Tracked M0–M13 snapshot; excludes M14. Sub-milestones include named b evidence runs. No chat/token/hour totals inferred.',
  milestones: [...milestones].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
  milestoneCount: milestones.size,
  briefs: files.filter((file) => /^docs\/briefs\/M.*\.md$/.test(file)),
  handoffs: files.filter((file) => /^docs\/handoff\/M.*\.md$/.test(file)),
  commitCount: commits.length,
  commits,
  tests: {
    source: 'evidence/m13-checks.txt',
    typescript: typescriptTests.reduce((sum, count) => sum + count, 0),
    typescriptByWorkspace: typescriptTests,
    contracts: Math.max(...contractTests),
    scope:
      'Observed passing tests in the M13 gate, not source declarations; duplicate Forge invocation counted once. Browser journeys excluded.',
  },
  evidenceFileCount: evidenceFiles.length,
  evidenceFiles,
  failureRecordCount: failures.length,
  failureRecords: failures,
  failureMethod:
    'JSON top-level status FAILED/FAIL/UNCONFIRMED/REVERTED or error field; text explicit nonzero exit/failure/error markers. Failure-bearing records, not unique runs; nested negative controls excluded.',
  transactionHashCount: transactions.size,
  transactionHashMethod:
    'Unique case/prefix-normalized 32-byte hashes in explicit transaction fields, or hash with sibling block/blockNumber/height, in evidence JSON only. Recorded live references, including failed/unconfirmed broadcasts; not a successful-receipt count or fresh chain reread.',
  transactions: [...transactions].sort(([a], [b]) => a.localeCompare(b)).map(([hash, sources]) => ({ hash, sources })),
  reviewCorrectionCount: reviewRows.length,
  reviewCorrectionMethod:
    'One row in AI_USAGE Where review changed the build = one correction example; overlapping error table and QCAI individual findings are not added again.',
};
writeFileSync(new URL('evidence/m14-ai-usage-stats.json', root), JSON.stringify(report, null, 2) + '\n');
console.log(
  JSON.stringify(
    {
      milestones: milestones.size,
      briefs: report.briefs.length,
      handoffs: report.handoffs.length,
      commits: commits.length,
      tests: report.tests,
      evidenceFiles: evidenceFiles.length,
      failureRecords: failures.length,
      transactionHashes: transactions.size,
      reviewCorrections: reviewRows.length,
    },
    null,
    2,
  ),
);
if (process.argv.includes('--checks')) {
  const output = new URL('evidence/m14-checks.txt', root);
  if (existsSync(output)) copyFileSync(output, new URL(`evidence/m14-checks-attempt-${String(Date.now())}.txt`, root));
  const interrupted = '/tmp/quaestor-m14-gate.txt';
  if (existsSync(interrupted) && !existsSync(new URL('evidence/m14-checks-interrupted.txt', root))) {
    writeFileSync(
      new URL('evidence/m14-checks-interrupted.txt', root),
      'Interrupted initial pnpm gate; no completion or success claimed.\n' + readFileSync(interrupted, 'utf8'),
    );
  }
  writeFileSync(
    output,
    `Command: pnpm evidence --m14-ai-usage-stats --checks\nStarting commit: ${git('rev-parse', 'HEAD')}\nWorking tree: M14 documentation and reporting changes\n`,
  );
  const result = spawnSync('pnpm', ['gate'], { cwd: root, encoding: 'utf8', maxBuffer: 16000000 });
  appendFileSync(output, `\n$ pnpm gate\n${result.stdout}${result.stderr}\nexit=${String(result.status)}\n`);
  console.log(`pnpm gate: exit=${String(result.status)}; full output evidence/m14-checks.txt`);
  if (result.status !== 0) process.exitCode = 1;
}
