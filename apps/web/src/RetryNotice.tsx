import { useEffect, useState } from 'react';
import { subscribeReadRetry } from '@quaestor/chain/browser';
export function RetryNotice() {
  const [active, setActive] = useState(false);
  useEffect(() => subscribeReadRetry(setActive), []);
  return active ? (
    <div role="status" className="network-retry-notice">
      QoreChain testnet is slow to respond, retrying…
    </div>
  ) : null;
}
