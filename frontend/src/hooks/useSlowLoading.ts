'use client';

import { useEffect, useState } from 'react';

/**
 * True once `loading` has lasted longer than `afterMs`.
 *
 * The API runs on a host that sleeps when idle; the first request after a quiet
 * spell can take up to a minute. Use this to swap a silent spinner for an
 * honest "still working" message.
 */
export function useSlowLoading(loading: boolean, afterMs = 6000): boolean {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!loading) {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), afterMs);
    return () => clearTimeout(timer);
  }, [loading, afterMs]);

  return slow;
}

export const SLOW_LOADING_MESSAGE =
  'Still loading. Our listings server sleeps when it’s quiet and can take up to a minute to wake up.';
