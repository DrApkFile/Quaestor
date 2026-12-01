import { describe, expect, it, vi, afterEach } from 'vitest';
import { readRetryTransport, retryRead, transientReadError } from '../src/readRetry.js';
const transient = Object.assign(new Error('failed to fetch header by number'), { code: -32000 });
afterEach(() => vi.unstubAllGlobals());
describe('bounded read retries', () => {
  it('A12 transient reads retry and succeed using every bounded delay', async () => {
    const read = vi
      .fn()
      .mockRejectedValueOnce(transient)
      .mockRejectedValueOnce(transient)
      .mockRejectedValueOnce(transient)
      .mockRejectedValueOnce(transient)
      .mockResolvedValue('ok');
    const wait = vi.fn(() => Promise.resolve());
    await expect(retryRead(read, wait, () => 0)).resolves.toBe('ok');
    expect(wait.mock.calls).toEqual([[500], [1000], [2000], [4000]]);
  });
  it('A12 non-transient RPC and HTTP errors fail immediately', async () => {
    for (const error of [
      Object.assign(new Error('execution reverted'), { code: -32000 }),
      Object.assign(new Error('failed to fetch header'), { code: -32602 }),
      Object.assign(new Error('bad request'), { status: 400 }),
      new Error('invalid proof'),
    ]) {
      const read = vi.fn().mockRejectedValue(error);
      await expect(retryRead(read)).rejects.toBe(error);
      expect(read).toHaveBeenCalledTimes(1);
    }
    expect(transientReadError(Object.assign(new Error('busy'), { status: 503 }))).toBe(true);
    expect(transientReadError(new TypeError('Failed to fetch'))).toBe(true);
    expect(transientReadError(new TypeError('Load failed'))).toBe(true);
    expect(transientReadError(new Error('connect ECONNREFUSED'))).toBe(true);
  });
  it('A12 exhausted transient reads keep NETWORK_UNAVAILABLE', async () => {
    const read = vi.fn().mockRejectedValue(transient);
    await expect(retryRead(read, () => Promise.resolve())).rejects.toThrow('NETWORK_UNAVAILABLE');
    expect(read).toHaveBeenCalledTimes(5);
  });
  it('A12 broadcasts are never retried', async () => {
    const fetcher = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetcher);
    const transport = readRetryTransport('https://rpc.example')({ retryCount: 0 });
    await expect(transport.request({ method: 'eth_sendRawTransaction', params: ['0x00'] })).rejects.toThrow();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('A12 pinned blocks and latest tags remain unchanged across retries', async () => {
    for (const block of ['0x123', 'latest']) {
      const bodies: unknown[] = [];
      const fetcher = vi.fn((_input: unknown, init?: RequestInit) => {
        if (typeof init?.body !== 'string') throw new Error('RPC_BODY_REQUIRED');
        const body = JSON.parse(init.body) as { id: number; params: unknown[] };
        bodies.push(body.params);
        return Promise.resolve(
          new Response(
            JSON.stringify(
              bodies.length === 1
                ? { jsonrpc: '2.0', id: body.id, error: { code: -32000, message: 'failed to get rpc block' } }
                : { jsonrpc: '2.0', id: body.id, result: '0x01' },
            ),
            { headers: { 'Content-Type': 'application/json' } },
          ),
        );
      });
      vi.stubGlobal('fetch', fetcher);
      const transport = readRetryTransport('https://rpc.example')({ retryCount: 0 });
      await expect(transport.request({ method: 'eth_call', params: [{ to: '0x123' }, block] })).resolves.toBe('0x01');
      expect(bodies).toEqual([
        [{ to: '0x123' }, block],
        [{ to: '0x123' }, block],
      ]);
    }
  });
});
