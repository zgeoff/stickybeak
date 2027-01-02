import { isRecord } from '@zgeoff/std';

// impz lists an HTTPS address only while it serves a certificate, which a test impd can't get. Adds
// two to an answer of `imps.url`, under the same host label as the address on the host: the one of a
// service `metrics`, then the imp's own.
export async function addHTTPSAddress(answer: Response): Promise<Response> {
  const body: unknown = await answer.clone().json();

  const result = isRecord(body) ? body['json'] : undefined;
  const listed: unknown = isRecord(result) ? result['addresses'] : undefined;

  // a refusal lists no addresses
  if (!Array.isArray(listed)) {
    return answer;
  }

  const addresses: unknown[] = listed;

  const local = addresses
    .filter((address) => isRecord(address))
    .find((address) => address['kind'] === 'local' && address['service'] === null);

  const [label] = new URL(String(local?.['url'])).hostname.split('.');

  const https = [
    { kind: 'https', url: `https://metrics--${label}.impz.example.com`, service: 'metrics' },
    { kind: 'https', url: `https://${label}.impz.example.com`, service: null },
  ];

  return Response.json({ json: { addresses: [...addresses, ...https] } });
}
