import 'server-only';
import { getStore } from '@netlify/blobs';

/**
 * STORAGE=blobs keeps data in Netlify Blobs: serverless hosts have no persistent disk.
 * Without it everything stays in local files (DATA_DIR and public/uploads).
 */
export const USE_BLOBS = process.env.STORAGE === 'blobs';

/**
 * Next.js tees every deduplicated fetch, and the Blobs client then waits forever while cancelling the body
 * of a 404. Requests with an abort signal are not deduplicated, so a missing key resolves to null at once.
 */
const plainFetch: typeof fetch = (input, init) => fetch(input, { ...init, cache: 'no-store', signal: AbortSignal.timeout(20_000) });

/** Strong consistency: every request may hit another instance, and it must see the latest save. */
export const dataStore = () => getStore({ name: 'usta-data', consistency: 'strong', fetch: plainFetch });
export const mediaStore = () => getStore({ name: 'usta-media', consistency: 'strong', fetch: plainFetch });
