import { waitForOperation } from '@impz/client';
import type { Changed, ImpClient } from '@impz/client';

// Waits for the end of a change that impz answered, because impz answers once it has stored the
// work and then goes on with it. Throws when the work fails. A change with no operation had nothing
// left to do.
export async function waitForChange(
  client: ImpClient,
  changed: Changed<unknown>,
  signal: AbortSignal,
): Promise<void> {
  if (changed.operationID !== null) {
    await waitForOperation(client, changed.operationID, { signal });
  }
}
