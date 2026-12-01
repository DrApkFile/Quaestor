import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { z } from 'zod';
import { decryptVault } from '../apps/web/src/vault.ts';
import { accountSealKeys } from '../packages/chain/src/tickets/sealKeys.ts';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const require = createRequire(new URL('../packages/chain/package.json', import.meta.url));
const { deriveUnifiedAccount } = await import(require.resolve('@qorechain/sdk'));
const { password } = z.object({ password: z.string() }).strict().parse(JSON.parse(readFileSync('.accounts/v1/session.json', 'utf8')));
const payload = await decryptVault(JSON.parse(readFileSync('.accounts/v1/backup.json', 'utf8')), password);
const account = await deriveUnifiedAccount(payload.mnemonic, 0);
const keys = accountSealKeys(account);
const values = new Set([password, payload.mnemonic, account.privateKey]);
for (const bytes of [account.pqc.secretKey, keys.seed, keys.mlkemSecretKey, keys.x25519SecretKey]) {
  values.add(Buffer.from(bytes).toString('hex'));
  values.add(Buffer.from(bytes).toString('base64'));
  values.add(JSON.stringify(Array.from(bytes)));
}
writeFileSync('.accounts/v1/scan-secrets.json', JSON.stringify([...values]), { mode: 0o600 });
console.log('V1 local secret values collected; values excluded.');
