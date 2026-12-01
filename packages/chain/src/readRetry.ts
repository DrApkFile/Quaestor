import { createTransport, http, type EIP1193RequestFn, type Transport } from 'viem';
const delays = [500, 1000, 2000, 4000] as const;
const methods = new Set([
  'eth_blockNumber',
  'eth_getBlockByNumber',
  'eth_getBlockByHash',
  'eth_getLogs',
  'eth_call',
  'eth_getTransactionReceipt',
  'eth_estimateGas',
]);
const listeners = new Set<(active: boolean) => void>();
let pending = 0;
export function subscribeReadRetry(listener: (active: boolean) => void) {
  listeners.add(listener);
  listener(pending > 0);
  return () => {
    listeners.delete(listener);
  };
}
function notify(delta: number) {
  pending += delta;
  for (const listener of listeners) listener(pending > 0);
}
export function transientReadError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const value = error as { code?: unknown; status?: unknown; message?: unknown; cause?: unknown; name?: unknown };
  if (value.code === -32000)
    return (
      typeof value.message === 'string' &&
      /failed to fetch header|failed to get receipts|tx not found|failed to get rpc block/i.test(value.message)
    );
  if (typeof value.code === 'number')
    return value.cause !== undefined && value.cause !== error && transientReadError(value.cause);
  if (typeof value.status === 'number') return [429, 502, 503, 504].includes(value.status);
  if (value.name === 'AbortError') return false;
  if (value.name === 'TimeoutError') return true;
  if (
    typeof value.message === 'string' &&
    /failed to fetch|fetch failed|network error|networkerror|network request failed|ECONNRESET|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|EHOSTUNREACH|ENETUNREACH|load failed|network connection/i.test(
      value.message,
    )
  )
    return true;
  return value.cause !== undefined && value.cause !== error && transientReadError(value.cause);
}
export async function retryRead<T>(
  read: () => Promise<T>,
  wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  jitter = Math.random,
): Promise<T> {
  let retrying = false;
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        return await read();
      } catch (error: unknown) {
        if (!transientReadError(error)) throw error;
        const delay = delays[attempt];
        if (delay === undefined) throw new Error('NETWORK_UNAVAILABLE', { cause: error });
        if (!retrying) {
          retrying = true;
          notify(1);
        }
        await wait(delay + Math.floor(jitter() * 250));
      }
    }
  } finally {
    if (retrying) notify(-1);
  }
}
export function readRetryTransport(url: string): Transport {
  return (options) => {
    const base = http(url, { retryCount: 0 })(options);
    return createTransport({
      key: 'bounded-read',
      name: 'Bounded read retry',
      type: 'custom',
      retryCount: 0,
      request: ((args) =>
        methods.has(args.method) ? retryRead(() => base.request(args)) : base.request(args)) as EIP1193RequestFn,
    });
  };
}
let originalFetch: typeof fetch | undefined;
export async function retryGet(input: string, init?: RequestInit) {
  const read = async () => {
    const response = await (originalFetch ?? globalThis.fetch)(input, init);
    if ([429, 502, 503, 504].includes(response.status))
      throw Object.assign(new Error('HTTP_READ_FAILED'), { status: response.status });
    return response;
  };
  return (init?.method ?? 'GET').toUpperCase() === 'GET'
    ? retryRead(read)
    : (originalFetch ?? globalThis.fetch)(input, init);
}
export function installRelayReadRetry(origin: string) {
  if (originalFetch) return;
  originalFetch = globalThis.fetch.bind(globalThis);
  const raw = originalFetch;
  globalThis.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
    return url.startsWith(`${origin}/api/qore/`) && method === 'GET'
      ? retryGet(url, init ?? (input instanceof Request ? { headers: input.headers, signal: input.signal } : undefined))
      : raw(input, init);
  };
}
