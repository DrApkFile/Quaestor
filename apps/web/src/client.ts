import { createPublicClient, type PublicClient } from 'viem';
import {
  deploymentSchema,
  dianaChain,
  readRetryTransport,
  installRelayReadRetry,
  type AuditConfig,
} from '@quaestor/chain/browser';
import raw from '../../../config/m5.json';
import { cachedVkey, type DownloadProgress } from './circuits.js';
export const deployment = deploymentSchema.parse(raw);
const base = deployment.chain;
export const browserChain = {
  ...base,
  rest: `${location.origin}/api/qore/rest`,
  consensusRpc: `${location.origin}/api/qore/rpc`,
};
installRelayReadRetry(location.origin);
export const client: PublicClient = createPublicClient({
  chain: dianaChain,
  transport: readRetryTransport(base.evmRpc),
});
export const readerConfig = (progress: (value: DownloadProgress) => void): AuditConfig => ({
  client,
  chain: browserChain,
  books: deployment.books,
  board: deployment.board,
  legacyBooks: deployment.legacyBooks,
  vkey: (name) => cachedVkey(name, progress),
});
