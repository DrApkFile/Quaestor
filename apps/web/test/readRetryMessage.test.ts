import { expect, it } from 'vitest';
import { errorMessage } from '../src/messages.js';
it('A12 exhausted wrapped reads keep the network failure message', () => {
  const error = new Error('RPC request failed', { cause: new Error('NETWORK_UNAVAILABLE') });
  expect(errorMessage(error)).toBe('The chain could not be reached. Check your connection and retry.');
});
