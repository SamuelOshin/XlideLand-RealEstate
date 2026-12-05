import type { Listing, PaginatedResponse } from '@/types';

/** How long the server keeps a copy of the featured listings (seconds). */
export const FEATURED_REVALIDATE_SECONDS = 600;

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000').replace(/\/api\/?$/, '');

/**
 * Featured listings fetched on the server and cached with ISR.
 *
 * The API host sleeps when idle and can take ~a minute to wake. Serving a cached
 * copy means visitors see listings immediately while the cache refreshes in the
 * background. Returns null so the page still renders and the client falls back
 * to fetching on its own; failures are logged for server-side diagnosis.
 */
export async function getFeaturedListings(limit = 6): Promise<PaginatedResponse<Listing> | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/listings/featured/?page=1&limit=${limit}`, {
      next: { revalidate: FEATURED_REVALIDATE_SECONDS, tags: ['featured-listings'] },
      // Don't hold a build or a background refresh hostage to a cold start.
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      console.error(`Featured listings request failed with status ${res.status}`);
      return null;
    }
    const data = (await res.json()) as PaginatedResponse<Listing>;
    if (!Array.isArray(data?.results)) {
      console.error('Featured listings response did not contain a results array');
      return null;
    }
    return data;
  } catch (error) {
    console.error('Featured listings request failed', error);
    return null;
  }
}
