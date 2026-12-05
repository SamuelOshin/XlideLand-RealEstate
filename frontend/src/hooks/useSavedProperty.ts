'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { favoritesAPI } from '@/lib/api';
import { redirectToAuth } from '@/lib/auth-utils';

/**
 * Save / unsave a listing for the signed-in user.
 * Signed-out visitors are sent to sign in and brought back to this page.
 */
export function useSavedProperty(listingId: number | null) {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [favoriteId, setFavoriteId] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!listingId || !isAuthenticated) {
      setFavoriteId(null);
      return;
    }
    let cancelled = false;
    setChecking(true);
    favoritesAPI
      .getFavoriteForListing(listingId)
      .then(fav => { if (!cancelled) setFavoriteId(fav?.id ?? null); })
      .catch(() => { if (!cancelled) setFavoriteId(null); })
      .finally(() => { if (!cancelled) setChecking(false); });
    return () => { cancelled = true; };
  }, [listingId, isAuthenticated]);

  const toggle = useCallback(async () => {
    if (!listingId || pending) return;
    if (!isAuthenticated) {
      toast('Sign in to save properties', {
        description: "We'll bring you back here afterwards.",
      });
      redirectToAuth(router, undefined, 'login');
      return;
    }

    setPending(true);
    try {
      if (favoriteId) {
        await favoritesAPI.removeFavorite(favoriteId);
        setFavoriteId(null);
        toast.success('Removed from saved properties');
      } else {
        const fav = await favoritesAPI.addFavorite(listingId);
        setFavoriteId(fav.id);
        toast.success('Saved', { description: 'Find it any time under Saved properties in your dashboard.' });
      }
    } catch {
      toast.error(favoriteId ? "Couldn't remove this property" : "Couldn't save this property", {
        description: 'Check your connection and try again.',
      });
    } finally {
      setPending(false);
    }
  }, [favoriteId, isAuthenticated, listingId, pending, router]);

  return {
    isSaved: favoriteId !== null,
    isBusy: pending || checking || authLoading,
    toggle,
  };
}
