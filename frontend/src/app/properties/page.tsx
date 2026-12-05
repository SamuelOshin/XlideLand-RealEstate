'use client';

import React, { Suspense, useCallback, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  LayoutGrid,
  List,
  Loader2,
  MessageCircle,
  RotateCw,
  SearchX,
  X,
} from 'lucide-react';
import PropertyCard from '@/components/PropertyCard';
import SearchForm from '@/components/SearchForm';
import Pagination from '@/components/ui/Pagination';
import { Button } from '@/components/ui/button';
import { useListings, convertListingToProperty } from '@/hooks/useListings';
import { useSlowLoading, SLOW_LOADING_MESSAGE } from '@/hooks/useSlowLoading';
import {
  PROPERTY_TYPES,
  SearchFilters,
  SortOption,
  SORT_OPTIONS,
  describeFilters,
  filtersFromSearchParams,
  propertiesHref,
  sortFromSearchParams,
  toListingApiParams,
} from '@/lib/listingFilters';
import { createGeneralInquiryMessage, createWhatsAppLink } from '@/lib/whatsapp';

const SEARCH_INPUT_ID = 'property-search';

function gridClass(count: number, viewMode: 'grid' | 'list') {
  if (viewMode === 'list') return 'grid grid-cols-1 gap-6';
  if (count === 1) return 'mx-auto grid max-w-xl grid-cols-1 gap-6';
  if (count === 2) return 'mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2';
  return 'grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3';
}

function PropertiesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const queryKey = searchParams.toString();
  const filters = useMemo(() => filtersFromSearchParams(searchParams), [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const sortBy = useMemo(() => sortFromSearchParams(searchParams), [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const apiParams = useMemo(() => toListingApiParams(filters, sortBy), [filters, sortBy]);
  const activeFilters = useMemo(() => describeFilters(filters), [filters]);

  const {
    listings,
    loading,
    error,
    pagination,
    goToPage,
    nextPage,
    previousPage,
    refetch,
    totalCount,
  } = useListings(apiParams, { page: 1, limit: 12, enabled: true });

  const navigate = useCallback(
    (nextFilters: SearchFilters, nextSort: SortOption = sortBy) => {
      router.push(propertiesHref(nextFilters, nextSort), { scroll: false });
    },
    [router, sortBy]
  );
  const clearAll = useCallback(() => navigate({}), [navigate]);
  const removeFilter = useCallback(
    (key: keyof SearchFilters) => {
      navigate({ ...filters, [key]: undefined });
    },
    [filters, navigate]
  );

  const properties = useMemo(() => (listings ?? []).map(convertListingToProperty), [listings]);
  const resultCount = pagination?.total ?? totalCount ?? properties.length;
  const resultLabel = `${resultCount.toLocaleString('en-NG')} ${
    resultCount === 1 ? 'property' : 'properties'
  }`;
  const slowLoading = useSlowLoading(loading);
  const isInitialLoad = loading && properties.length === 0 && !error;
  const whatsappHref = createWhatsAppLink(createGeneralInquiryMessage());

  return (
    <main className="min-h-screen bg-stone-50">
      <section
        className="bg-gradient-to-br from-green-950 via-emerald-950 to-slate-950 px-4 pb-10 pt-28 text-white sm:px-6 sm:pb-12 lg:px-8"
        aria-labelledby="properties-heading"
      >
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-green-200">
            Lagos · Abuja
          </p>
          <h1
            id="properties-heading"
            className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl"
          >
            Find your next place.
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-green-50/90 sm:text-lg">
            Browse current listings, then narrow your search by area, budget in Naira, and property
            type.
          </p>
          <div className="mt-6 rounded-2xl bg-white p-3 text-gray-950 shadow-xl sm:p-5">
            <SearchForm
              variant="inline"
              id={SEARCH_INPUT_ID}
              initialFilters={filters}
              onSearch={(next) => navigate(next)}
            />
          </div>

          {/* Quick Category Pills */}
          <div className="mt-5 flex flex-wrap items-center gap-2" aria-label="Quick property type filters">
            <button
              type="button"
              onClick={() => navigate({ ...filters, propertyType: undefined })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                !filters.propertyType
                  ? 'bg-white text-green-950 font-semibold'
                  : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              All types
            </button>
            {PROPERTY_TYPES.map((type) => {
              const active = filters.propertyType === type.value;
              return (
                <button
                  key={type.value}
                  type="button"
                  onClick={() =>
                    navigate({
                      ...filters,
                      propertyType: active ? undefined : type.value,
                    })
                  }
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-green-950 font-semibold'
                      : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {type.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
        aria-labelledby="results-heading"
      >
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="results-heading" className="text-2xl font-semibold text-gray-950" aria-live="polite">
              {isInitialLoad ? 'Loading properties…' : resultLabel}
            </h2>
            <p className="mt-1 text-sm text-gray-700">
              {filters.location ? `Showing results for “${filters.location}”` : 'Available listings'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex rounded-lg border border-gray-300 bg-white p-1"
              role="group"
              aria-label="Layout view"
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-green-800 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  viewMode === 'list'
                    ? 'bg-green-800 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <List className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">List</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="properties-sort" className="text-sm font-medium text-gray-800">
                Sort by
              </label>
              <select
                id="properties-sort"
                value={sortBy}
                onChange={(event) => navigate(filters, event.target.value as SortOption)}
                className="min-h-11 rounded-lg border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {activeFilters.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2" aria-label="Active filters">
            {activeFilters.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => removeFilter(key)}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 text-sm font-medium text-green-950 hover:bg-green-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800"
                aria-label={`Remove filter: ${label}`}
              >
                {label}
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAll}
              className="min-h-10 px-2 text-sm font-semibold text-gray-800 underline underline-offset-4"
            >
              Clear filters
            </button>
          </div>
        )}

        {error && (
          <div role="alert" className="mb-6 rounded-2xl border border-red-200 bg-white p-6 text-center">
            <AlertCircle className="mx-auto mb-3 h-9 w-9 text-red-700" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-gray-950">We couldn&apos;t load properties</h3>
            <p className="mx-auto mt-2 max-w-lg text-gray-700">
              The listings service may be starting up. Please try again in a moment.
            </p>
            <Button onClick={refetch} className="mt-4 bg-green-800 text-white hover:bg-green-900">
              <RotateCw className="mr-2 h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
          </div>
        )}

        {slowLoading && (
          <p
            role="status"
            className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            {SLOW_LOADING_MESSAGE}
          </p>
        )}

        {isInitialLoad && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
            {[1, 2, 3].map((item) => (
              <div key={item} className="animate-pulse overflow-hidden rounded-2xl bg-white">
                <div className="h-56 bg-gray-200" />
                <div className="space-y-3 p-6">
                  <div className="h-5 w-2/3 rounded bg-gray-200" />
                  <div className="h-4 w-1/2 rounded bg-gray-200" />
                  <div className="h-4 w-1/3 rounded bg-gray-200" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && properties.length === 0 && (
          <div className="rounded-2xl border border-gray-200 bg-white px-6 py-12 text-center">
            <SearchX className="mx-auto mb-3 h-10 w-10 text-gray-600" aria-hidden="true" />
            <h3 className="text-xl font-semibold text-gray-950">
              {activeFilters.length ? 'No properties match your search' : 'No properties listed right now'}
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-gray-700">
              {activeFilters.length
                ? 'Try a wider area or remove some filters.'
                : 'Check back soon, or tell us what kind of property you are looking for.'}
            </p>
            <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
              {activeFilters.length > 0 && (
                <Button onClick={clearAll} className="bg-green-800 text-white hover:bg-green-900">
                  Clear filters
                </Button>
              )}
              <Button asChild variant="outline" className="border-gray-400 bg-white text-gray-950">
                <Link href="/contact">Contact the team</Link>
              </Button>
            </div>
          </div>
        )}

        {properties.length > 0 && (
          <div className={gridClass(properties.length, viewMode)}>
            {properties.map((property) => (
              <PropertyCard key={property.id} property={property} viewMode={viewMode} />
            ))}
          </div>
        )}

        {pagination && pagination.pages > 1 && (
          <Pagination
            pagination={pagination}
            onPageChange={goToPage}
            onNext={nextPage}
            onPrevious={previousPage}
            loading={loading}
            className="mt-10 justify-center"
            showInfo
            showPageNumbers
          />
        )}
      </section>

      {/* Buyer / Renter Assistance Band */}
      <section className="border-t border-gray-200 bg-white px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-2xl bg-green-950 p-8 text-white sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-green-200">
              Tailored property search
            </p>
            <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">
              Not seeing the exact property you need?
            </h2>
            <p className="mt-2 text-green-50/90">
              Tell us your target area in Lagos or Abuja and budget range—our team will help you
              shortlist matching options and schedule viewings.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 font-semibold text-green-950 hover:bg-green-50"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              Chat on WhatsApp
            </a>
            <Link
              href="/contact"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/60 px-6 font-semibold text-white hover:bg-white/10"
            >
              Send a brief
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function PropertiesPageWithSearch() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-50" role="status">
          <Loader2 className="mx-auto mt-32 h-8 w-8 animate-spin text-green-800" />
        </div>
      }
    >
      <PropertiesPage />
    </Suspense>
  );
}
