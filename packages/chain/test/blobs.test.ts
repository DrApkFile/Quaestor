import { it, expect, vi } from 'vitest';
import { sealBatch } from '@qorechain/qoreseal';
import { hashBytes, canonical } from '@quaestor/core';
import { toHex, toBytes, zeroAddress, type PublicClient } from 'viem';
import { assertPublishable, blobKindId } from '../src/blobPayload.js';
import { cacheBlobBoard, fetchBlob, scanBlobs } from '../src/blobs.js';
const bytes = sealBatch({
  epochKey: { epoch: 1n, key: new Uint8Array(32).fill(91) },
  context: `quaestor:0x${'11'.repeat(32)}:entry`,
  batchIndex: 0,
  data: toBytes('Synthetic fixture (demo)'),
}).blob;
const sha3 = hashBytes(bytes);
const tx = `0x${'22'.repeat(32)}` as const;
const board = { address: zeroAddress, deployBlock: 100n, chunkSize: 20n };
const log = (data: Uint8Array) => ({
  removed: false,
  blockNumber: 101n,
  transactionHash: tx,
  args: { kind: blobKindId('entry'), sha3, poster: zeroAddress, data: toHex(data) },
});
it('T-BLOB one pinned decision shares complete pages across concurrent filtered reads and still rehashes bytes', async () => {
  const getLogs = vi.fn((args: { fromBlock: bigint }) =>
    Promise.resolve(args.fromBlock === 100n ? [log(new Uint8Array([1, 2])), log(bytes)] : []),
  );
  const client = { getLogs } as unknown as PublicClient;
  const cached = cacheBlobBoard(client, board, 145n);
  const [found, absent, discovered] = await Promise.all([
    fetchBlob(client, cached, sha3, 145n, 'entry'),
    fetchBlob(client, cached, sha3, 145n, 'grant'),
    scanBlobs(client, cached, 145n, { kind: blobKindId('entry') }),
  ]);
  expect(found).toMatchObject({ kind: 'FOUND', bytes, sha3 });
  expect(absent).toEqual({ kind: 'BLOB_UNAVAILABLE', reason: 'NOT_POSTED' });
  expect(discovered).toHaveLength(2);
  expect(getLogs).toHaveBeenCalledTimes(3);
  expect(getLogs).toHaveBeenLastCalledWith(expect.objectContaining({ fromBlock: 140n, toBlock: 145n, args: {} }));
});
it('T-BLOB a snapshot is never reused at a different height or by a fresh decision', async () => {
  const getLogs = vi.fn((parameters: { fromBlock: bigint; toBlock: bigint }) =>
    Promise.resolve(parameters.fromBlock <= 101n && parameters.toBlock >= 101n ? [log(bytes)] : []),
  );
  const client = { getLogs } as unknown as PublicClient;
  const single = { ...board, chunkSize: 100n };
  const cached = cacheBlobBoard(client, single, 110n);
  await fetchBlob(client, cached, sha3, 110n, 'entry');
  await fetchBlob(client, cached, sha3, 111n, 'entry');
  await fetchBlob(client, cacheBlobBoard(client, single, 110n), sha3, 110n, 'entry');
  expect(getLogs).toHaveBeenCalledTimes(3);
  expect(getLogs.mock.calls.map(([parameters]) => parameters.toBlock)).toEqual([110n, 111n, 110n]);
});
it('T-BLOB a failed history remains unavailable and a fresh decision can recover', async () => {
  const getLogs = vi
    .fn()
    .mockRejectedValueOnce(new Error('NETWORK_UNAVAILABLE'))
    .mockResolvedValue([log(bytes)]);
  const client = { getLogs } as unknown as PublicClient;
  const cached = cacheBlobBoard(client, board, 110n);
  expect(await fetchBlob(client, cached, sha3, 110n, 'entry')).toEqual({
    kind: 'BLOB_UNAVAILABLE',
    reason: 'NETWORK_UNAVAILABLE',
  });
  expect(await fetchBlob(client, cached, sha3, 110n, 'entry')).toEqual({
    kind: 'BLOB_UNAVAILABLE',
    reason: 'NETWORK_UNAVAILABLE',
  });
  expect(getLogs).toHaveBeenCalledTimes(1);
  expect(await fetchBlob(client, cacheBlobBoard(client, board, 110n), sha3, 110n, 'entry')).toMatchObject({
    kind: 'FOUND',
  });
  expect(getLogs).toHaveBeenCalledTimes(2);
});
it('T-BLOB paged topic reads rehash bytes and ignore forged candidates when a valid copy exists', async () => {
  const getLogs = vi.fn((args: { fromBlock: bigint }) =>
    Promise.resolve(args.fromBlock === 100n ? [log(new Uint8Array([1, 2])), log(bytes)] : []),
  );
  const client = { getLogs } as unknown as PublicClient;
  expect(await fetchBlob(client, board, sha3, 145n, 'entry')).toMatchObject({ kind: 'FOUND', sha3, bytes });
  expect(getLogs).toHaveBeenCalledTimes(3);
  expect(getLogs).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({ args: { sha3, kind: blobKindId('entry') }, fromBlock: 100n, toBlock: 119n }),
  );
  expect(getLogs).toHaveBeenLastCalledWith(expect.objectContaining({ fromBlock: 140n, toBlock: 145n }));
});
it('T-BLOB absent and corrupt public hash claims are unavailable and TAMPERED', async () => {
  const empty = { getLogs: () => Promise.resolve([]) } as unknown as PublicClient;
  expect(await fetchBlob(empty, board, sha3, 110n)).toEqual({ kind: 'BLOB_UNAVAILABLE', reason: 'NOT_POSTED' });
  const forged = { getLogs: () => Promise.resolve([log(new Uint8Array([1, 2]))]) } as unknown as PublicClient;
  expect(await fetchBlob(forged, board, sha3, 110n)).toEqual({ kind: 'TAMPERED' });
});
it('T-BLOB publisher refuses plaintext and secret-bearing unsigned JSON', () => {
  assertPublishable('entry', bytes);
  expect(() => {
    assertPublishable('entry', toBytes(canonical({ secret: 'synthetic-secret', amount: '1' })));
  }).toThrow('BLOB_FORMAT_INVALID');
  expect(() => {
    assertPublishable('card', toBytes(canonical({ mnemonic: 'synthetic fixture (demo)' })));
  }).toThrow('BLOB_FORMAT_INVALID');
  expect(() => {
    assertPublishable('entry', new Uint8Array(24577));
  }).toThrow('BLOB_SIZE_INVALID');
});
