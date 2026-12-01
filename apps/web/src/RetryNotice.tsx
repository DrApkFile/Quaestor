import { useEffect, useState } from 'react';
import { subscribeReadRetry } from '@quaestor/chain/browser';
export function RetryNotice() {
  const [active, setActive] = useState(false);
  useEffect(() => subscribeReadRetry(setActive), []);
  return active ? (
    <aside aria-label="Network status" className="network-retry-notice">
      <span role="status">QoreChain testnet is slow to respond, retrying…</span>
    </aside>
  ) : null;
}
