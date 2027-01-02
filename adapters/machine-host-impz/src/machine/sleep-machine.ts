import type { MachineHost } from '@stickybeak/previews';
import { pickFailure } from '../client/pick-failure.ts';
import { isNotFound, readImp } from '../client/read-imp.ts';
import { toImpzError } from '../client/to-impz-error.ts';
import { waitForChange } from '../client/wait-for-change.ts';
import { withTimeLimit } from '../client/with-time-limit.ts';
import { answerLimitMs } from '../constants.ts';
import type { ImpzHostContext } from '../types.ts';
import { buildRef } from './build-ref.ts';

export async function sleepMachine(
  ctx: ImpzHostContext,
  name: string,
): ReturnType<MachineHost['sleep']> {
  const ref = buildRef(ctx.options.project, name);

  try {
    // A sleep that passes the limit and lands late costs nothing, because impz keeps the imp's
    // memory and its next request or command wakes it.
    return await withTimeLimit(ctx.options.clock, answerLimitMs, (signal) =>
      sendSleep(ctx, ref, signal),
    );
  } catch (error) {
    throw toImpzError(error, ctx.options.token);
  }
}

async function sendSleep(
  ctx: ImpzHostContext,
  ref: string,
  signal: AbortSignal,
): ReturnType<MachineHost['sleep']> {
  try {
    const slept = await ctx.client.imps.sleep({ name: ref }, { signal });

    await waitForChange(ctx.client, slept, signal);

    return { kind: 'asleep' };
  } catch (error) {
    if (isNotFound(error)) {
      return { kind: 'asleep' };
    }

    // impz refuses a sleep in its answer, or in the operation that the answer names
    const failure = pickFailure(error);

    if (failure.kind !== 'refused') {
      throw error;
    }

    if (failure.code === 'LEASED') {
      return { kind: 'refused', reason: failure.message };
    }

    if (failure.code !== 'INVALID_STATE') {
      throw error;
    }

    const imp = await readImp(ctx.client, ref, signal);

    // a stopped imp, or one in error, holds no memory
    if (imp?.state === 'creating') {
      return { kind: 'refused', reason: failure.message };
    }

    return { kind: 'asleep' };
  }
}
