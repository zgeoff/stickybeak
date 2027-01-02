import type { Imp, ImpClient } from '@impz/client';
import type { Machine } from '@stickybeak/previews';
import { ImpzError } from '../impz-error.ts';

// The machine that an imp is. Its URL is the HTTPS address that impz lists for its port, which no
// name rule here can stand in for. The imp's own `url` field is the address on the impz host.
export async function readMachine(
  client: ImpClient,
  imp: Imp,
  signal: AbortSignal,
): Promise<Machine> {
  const listed = await client.imps.url({ name: imp.id }, { signal });

  // a service of the imp has an HTTPS address of its own
  const https = listed.addresses.find(
    (address) => address.kind === 'https' && address.service === null,
  );

  // impz lists it only while it serves a certificate
  if (https === undefined) {
    throw new ImpzError(
      `impz has no HTTPS address for ${imp.name}. Check that the impz host serves HTTPS.`,
    );
  }

  return {
    name: imp.name,
    state: imp.state === 'running' ? 'awake' : 'asleep',
    url: https.url,

    // the client hands a time over as a date
    lastRequestAt: imp.lastRequestAt === undefined ? null : imp.lastRequestAt.toISOString(),
  };
}
