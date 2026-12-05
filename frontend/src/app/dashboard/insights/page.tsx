'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Home,
  Loader2,
  MapPin,
  RefreshCw,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { convertListingToProperty } from '@/hooks/useListings';
import { listingsAPI } from '@/lib/api';
import { formatNaira } from '@/lib/currency';
import { propertiesHref } from '@/lib/listingFilters';
import { Property } from '@/types';

interface CitySummary {
  city: string;
  count: number;
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
}

interface TypeSummary {
  type: string;
  label: string;
  count: number;
  avgPrice: number;
}

export default function InsightsPage() {
  const [listings, setListings] = useState<Property[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listingsAPI.getListings({ limit: 100 });
      setListings((response.results || []).map(convertListingToProperty));
      setTotalCount(response.count ?? (response.results?.length || 0));
    } catch {
      setError('Could not load live inventory data right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const analytics = useMemo(() => {
    const prices = listings
      .map((item) => Number(item.price))
      .filter((value) => Number.isFinite(value) && value > 0)
      .sort((a, b) => a - b);

    const avgPrice =
      prices.length > 0
        ? Math.round(prices.reduce((sum, value) => sum + value, 0) / prices.length)
        : 0;

    const medianPrice =
      prices.length === 0
        ? 0
        : prices.length % 2 === 1
        ? prices[Math.floor(prices.length / 2)]
        : Math.round((prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2);

    const forSale = listings.filter((item) => item.listing_type !== 'rent').length;
    const forRent = listings.filter((item) => item.listing_type === 'rent').length;
    const featured = listings.filter((item) => item.isFeatured).length;

    // Group by city
    const cityMap = new Map<string, number[]>();
    listings.forEach((item) => {
      const city = item.location.city?.trim() || 'Other';
      const price = Number(item.price);
      if (!Number.isFinite(price) || price <= 0) return;
      const list = cityMap.get(city) ?? [];
      list.push(price);
      cityMap.set(city, list);
    });

    const cities: CitySummary[] = Array.from(cityMap.entries())
      .map(([city, cityPrices]) => ({
        city,
        count: cityPrices.length,
        avgPrice: Math.round(cityPrices.reduce((s, p) => s + p, 0) / cityPrices.length),
        minPrice: Math.min(...cityPrices),
        maxPrice: Math.max(...cityPrices),
      }))
      .sort((a, b) => b.count - a.count);

    // Group by property type
    const typeMap = new Map<string, number[]>();
    listings.forEach((item) => {
      const type = item.property_type?.trim() || 'other';
      const price = Number(item.price);
      const list = typeMap.get(type) ?? [];
      if (Number.isFinite(price) && price > 0) list.push(price);
      typeMap.set(type, list);
    });

    const types: TypeSummary[] = Array.from(typeMap.entries())
      .map(([type, typePrices]) => ({
        type,
        label: type.charAt(0).toUpperCase() + type.slice(1),
        count: typePrices.length,
        avgPrice:
          typePrices.length > 0
            ? Math.round(typePrices.reduce((s, p) => s + p, 0) / typePrices.length)
            : 0,
      }))
      .sort((a, b) => b.count - a.count);

    return { avgPrice, medianPrice, forSale, forRent, featured, cities, types };
  }, [listings]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center gap-3 text-gray-700" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-green-800" aria-hidden="true" />
          <span>Calculating insights from live XlideLand listings…</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl border border-gray-200 bg-white" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <section className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-white p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-red-700" aria-hidden="true" />
        <h1 className="mt-3 text-xl font-semibold text-gray-950">Unable to load market insights</h1>
        <p className="mt-2 text-sm text-gray-700">{error}</p>
        <button
          type="button"
          onClick={loadListings}
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-green-800 px-5 text-sm font-semibold text-white hover:bg-green-900"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-800">
            Live Inventory Snapshot
          </p>
          <h1 className="mt-1 text-2xl font-bold text-gray-950 sm:text-3xl">Market Insights</h1>
          <p className="mt-1 text-sm text-gray-700">
            Metrics calculated directly from current active listings on XlideLand.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={loadListings}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-800 hover:bg-stone-50"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </button>
          <Link
            href="/properties"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-green-800 px-4 text-sm font-semibold text-white hover:bg-green-900"
          >
            Browse listings
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between text-gray-600">
            <span className="text-sm font-medium">Active listings</span>
            <Home className="h-5 w-5 text-green-800" aria-hidden="true" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-950">{totalCount.toLocaleString('en-NG')}</p>
          <p className="mt-1 text-xs text-gray-600">{analytics.featured} featured properties</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between text-gray-600">
            <span className="text-sm font-medium">Average asking price</span>
            <TrendingUp className="h-5 w-5 text-green-800" aria-hidden="true" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-950">
            {analytics.avgPrice ? formatNaira(analytics.avgPrice) : '—'}
          </p>
          <p className="mt-1 text-xs text-gray-600">Across {listings.length} sampled listings</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between text-gray-600">
            <span className="text-sm font-medium">Median asking price</span>
            <Tag className="h-5 w-5 text-green-800" aria-hidden="true" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-950">
            {analytics.medianPrice ? formatNaira(analytics.medianPrice) : '—'}
          </p>
          <p className="mt-1 text-xs text-gray-600">Midpoint of active listings</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between text-gray-600">
            <span className="text-sm font-medium">Listing mix</span>
            <Building2 className="h-5 w-5 text-green-800" aria-hidden="true" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-950">
            {analytics.forSale} Sale · {analytics.forRent} Rent
          </p>
          <p className="mt-1 text-xs text-gray-600">Current catalogue split</p>
        </div>
      </div>

      {listings.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
          <p className="font-semibold text-gray-950">No active listings found yet</p>
          <p className="mt-1 text-sm text-gray-700">
            Once listings are published, live pricing and location breakdowns will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* City Breakdown */}
          <section className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-green-800" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-gray-950">By City</h2>
            </div>
            <p className="mt-1 text-sm text-gray-600">
              Active listing count and average asking price per city.
            </p>

            <div className="mt-5 divide-y divide-gray-100">
              {analytics.cities.map((row) => (
                <div key={row.city} className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <Link
                      href={propertiesHref({ location: row.city })}
                      className="font-semibold text-gray-950 hover:text-green-800 hover:underline"
                    >
                      {row.city}
                    </Link>
                    <p className="text-xs text-gray-600">
                      {row.count} {row.count === 1 ? 'listing' : 'listings'} · Range{' '}
                      {formatNaira(row.minPrice)} – {formatNaira(row.maxPrice)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-950">{formatNaira(row.avgPrice)}</p>
                    <p className="text-xs text-gray-500">Avg. price</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Property Type Breakdown */}
          <section className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-green-800" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-gray-950">By Property Type</h2>
            </div>
            <p className="mt-1 text-sm text-gray-600">
              Distribution across active property categories.
            </p>

            <div className="mt-5 space-y-4">
              {analytics.types.map((row) => {
                const pct = Math.max(8, Math.round((row.count / listings.length) * 100));
                return (
                  <div key={row.type}>
                    <div className="flex items-center justify-between text-sm">
                      <Link
                        href={propertiesHref({ propertyType: row.type })}
                        className="font-medium text-gray-950 hover:text-green-800 hover:underline"
                      >
                        {row.label}
                      </Link>
                      <span className="text-gray-700">
                        {row.count} ({row.avgPrice ? `Avg ${formatNaira(row.avgPrice)}` : '—'})
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-stone-100">
                      <div
                        className="h-full rounded-full bg-green-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
