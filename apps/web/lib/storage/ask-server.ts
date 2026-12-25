const SECOND = 1000;

/**
 * Sends a request that gives up after some time. Without that, one lost answer would stop everything that waits for it.
 * A large table takes longer than a short question.
 */
export const askServer = (address: string, options: RequestInit = {}, seconds = 15) =>
  fetch(address, { cache: 'no-store', ...options, signal: AbortSignal.timeout(seconds * SECOND) });

export const UPLOAD_SECONDS = 90;
