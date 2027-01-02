import { ORPCError, OperationError } from '@impz/client';
import type { Imp, ImpClient } from '@impz/client';
import { isRecord } from '@zgeoff/std';

// The imp that a ref or an ID names, or null when there is none.
export async function readImp(
  client: ImpClient,
  ref: string,
  signal: AbortSignal,
): Promise<Imp | null> {
  try {
    return await client.imps.get({ name: ref }, { signal });
  } catch (error) {
    if (isNotFound(error)) {
      return null;
    }

    throw error;
  }
}

// Whether impz found no imp, in its answer or in the work that followed. Any other thing that
// is missing, such as the operation, leaves open whether the imp is gone.
export function isNotFound(error: unknown): boolean {
  if (error instanceof OperationError) {
    return error.code === 'NOT_FOUND';
  }

  return (
    error instanceof ORPCError &&
    error.code === 'NOT_FOUND' &&
    isRecord(error.data) &&
    error.data['kind'] === 'imp'
  );
}
