import { expect, test } from 'bun:test';
import { addHTTPSAddress } from './add-https-address.ts';

test('it adds the HTTPS addresses of a service and of the imp that an answer is about', async () => {
  const local = { kind: 'local', url: 'http://kiln--previews.imp.localhost:7080', service: null };

  const answer = await addHTTPSAddress(Response.json({ json: { addresses: [local] } }));
  const body: unknown = await answer.json();

  expect(body).toStrictEqual({
    json: {
      addresses: [
        local,
        {
          kind: 'https',
          url: 'https://metrics--kiln--previews.impz.example.com',
          service: 'metrics',
        },
        { kind: 'https', url: 'https://kiln--previews.impz.example.com', service: null },
      ],
    },
  });
});

test('it leaves a refusal as it is', async () => {
  const answer = await addHTTPSAddress(
    Response.json({ json: { code: 'NOT_FOUND' } }, { status: 404 }),
  );

  const body: unknown = await answer.json();

  expect({ status: answer.status, body }).toStrictEqual({
    status: 404,
    body: { json: { code: 'NOT_FOUND' } },
  });
});
