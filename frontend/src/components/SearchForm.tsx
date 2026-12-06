'use client';

import React, { useEffect, useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  MapPin,
  Banknote,
  Filter,
  Bed,
  Bath,
  Square,
  SlidersHorizontal,
  ChevronDown,
  X,
} from 'lucide-react';
import {
  SearchFilters,
  PROPERTY_TYPES,
  cleanFilters,
  countActiveFilters,
  propertiesHref,
  toPositiveNumber,
} from '@/lib/listingFilters';

export type { SearchFilters };

interface SearchFormProps {
  /**
   * Called with cleaned filters on submit and on "Clear".
   * When omitted, the form navigates to /properties with the filters in the URL.
   */
  onSearch?: (filters: SearchFilters) => void;
  /** Filters to show, e.g. parsed from the current URL. The form follows changes to it. */
  initialFilters?: SearchFilters;
  variant?: 'hero' | 'inline' | 'sidebar';
  className?: string;
  /** Lets a page link straight to the main field (e.g. a "Start searching" button). */
  id?: string;
}

const PRICE_RANGES = [
  { value: '0-100000', label: 'Under ₦100K' },
  { value: '100000-250000', label: '₦100K – ₦250K' },
  { value: '250000-500000', label: '₦250K – ₦500K' },
  { value: '500000-1000000', label: '₦500K – ₦1M' },
  { value: '1000000-', label: 'Over ₦1M' },
];

const COUNTS = [1, 2, 3, 4, 5];

const LISTING_TOGGLE = [
  { value: '', label: 'All' },
  { value: 'sale', label: 'Buy' },
  { value: 'rent', label: 'Rent' },
] as const;

const fieldClass =
  'bg-white border-gray-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 text-gray-900 placeholder:text-gray-500';
const selectClass =
  'w-full min-w-0 border border-gray-300 rounded-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 bg-white text-gray-900';

function priceRangeValue(filters: SearchFilters): string {
  const min = filters.minPrice ?? 0;
  const max = filters.maxPrice;
  if (!filters.minPrice && !max) return '';
  const match = PRICE_RANGES.find(r => {
    const [lo, hi] = r.value.split('-');
    return Number(lo) === min && (hi ? Number(hi) === max : max === undefined);
  });
  return match ? match.value : 'custom';
}

const SearchForm: React.FC<SearchFormProps> = ({
  onSearch,
  initialFilters,
  variant = 'hero',
  className = '',
  id,
}) => {
  const router = useRouter();
  const uid = useId();
  const fid = (name: string) => `${uid}-${name}`;

  const [filters, setFilters] = useState<SearchFilters>(() => cleanFilters(initialFilters ?? {}));
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Follow the URL when it changes underneath us (back/forward, chip removal).
  const initialKey = JSON.stringify(cleanFilters(initialFilters ?? {}));
  useEffect(() => {
    setFilters(JSON.parse(initialKey));
  }, [initialKey]);

  const setText = (key: 'query' | 'location' | 'propertyType', value: string) =>
    setFilters(prev => ({ ...prev, [key]: value || undefined }));

  const setListingType = (value: string) => {
    const listingType = value === 'sale' || value === 'rent' ? value : undefined;
    setFilters(prev => ({ ...prev, listingType }));
  };

  const setNumber = (key: keyof SearchFilters, value: string) =>
    setFilters(prev => ({ ...prev, [key]: toPositiveNumber(value) }));

  const toggleCount = (key: 'bedrooms' | 'bathrooms', num: number) =>
    setFilters(prev => ({ ...prev, [key]: prev[key] === num ? undefined : num }));

  const handlePriceRangeChange = (range: string) => {
    if (range === '' || range === 'custom') {
      if (range === '') setFilters(prev => ({ ...prev, minPrice: undefined, maxPrice: undefined }));
      if (range === 'custom') setShowAdvanced(true);
      return;
    }
    const [min, max] = range.split('-');
    setFilters(prev => ({ ...prev, minPrice: toPositiveNumber(min), maxPrice: toPositiveNumber(max) }));
  };

  const submit = (next: SearchFilters) => {
    const clean = cleanFilters(next);
    if (onSearch) onSearch(clean);
    else router.push(propertiesHref(clean));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit(filters);
  };

  const clearFilters = () => {
    setFilters({});
    setShowAdvanced(false);
    // Only re-run the search when there is a search to undo.
    if (onSearch) onSearch({});
  };

  const activeCount = countActiveFilters(filters);
  const priceRange = priceRangeValue(filters);

  const countButtons = (key: 'bedrooms' | 'bathrooms', Icon: typeof Bed, noun: string) => (
    <div className="flex flex-wrap gap-2" role="group" aria-labelledby={fid(key)}>
      {COUNTS.map(num => {
        const active = filters[key] === num;
        return (
          <Button
            key={num}
            type="button"
            variant={active ? 'default' : 'outline'}
            size="sm"
            aria-pressed={active}
            aria-label={`${num} or more ${noun}`}
            onClick={() => toggleCount(key, num)}
            className="flex-1 min-w-[60px] h-10 sm:h-12"
          >
            <Icon className="h-4 w-4 mr-1" aria-hidden="true" />
            {num}+
          </Button>
        );
      })}
    </div>
  );

  // Fields shared by the hero's and the inline form's expanded panel.
  const advancedFields = (
    <div className="space-y-6">
      <div className="space-y-2">
        <label htmlFor={fid('query')} className="text-sm font-medium text-gray-700">Keywords</label>
        <Input
          id={fid('query')}
          placeholder="Pool, boys' quarters, gated estate…"
          value={filters.query ?? ''}
          onChange={e => setText('query', e.target.value)}
          className={`h-12 text-base ${fieldClass}`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-3">
          <span id={fid('bedrooms')} className="text-sm font-medium text-gray-700">Bedrooms</span>
          {countButtons('bedrooms', Bed, 'bedrooms')}
        </div>
        <div className="space-y-3">
          <span id={fid('bathrooms')} className="text-sm font-medium text-gray-700">Bathrooms</span>
          {countButtons('bathrooms', Bath, 'bathrooms')}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {([
          ['minPrice', 'Min price (₦)', '0', Banknote],
          ['maxPrice', 'Max price (₦)', 'Any', Banknote],
          ['minArea', 'Min area (sq ft)', '0', Square],
          ['maxArea', 'Max area (sq ft)', 'Any', Square],
        ] as const).map(([key, label, placeholder, Icon]) => (
          <div key={key} className="space-y-2">
            <label htmlFor={fid(key)} className="text-sm font-medium text-gray-700">{label}</label>
            <div className="relative">
              <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" aria-hidden="true" />
              <Input
                id={fid(key)}
                type="number"
                inputMode="numeric"
                min={0}
                placeholder={placeholder}
                value={filters[key] ?? ''}
                onChange={e => setNumber(key, e.target.value)}
                className={`pl-10 h-12 text-base ${fieldClass}`}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const clearButton = activeCount > 0 && (
    <Button
      type="button"
      variant="outline"
      onClick={clearFilters}
      className="flex items-center justify-center gap-2 h-12 px-6"
    >
      <X className="h-5 w-5" aria-hidden="true" />
      <span>Clear all</span>
    </Button>
  );

  // Buy / Rent as a native radio group: keyboard + screen-reader support for free.
  const listingToggle = (
    <fieldset className="inline-flex rounded-lg bg-stone-100 p-1">
      <legend className="sr-only">Buy or rent</legend>
      {LISTING_TOGGLE.map(option => (
        <label key={option.value || 'all'} className="relative">
          <input
            type="radio"
            name={fid('listing')}
            value={option.value}
            checked={(filters.listingType ?? '') === option.value}
            onChange={() => setListingType(option.value)}
            className="peer sr-only"
          />
          <span className="flex min-h-10 cursor-pointer items-center rounded-md px-4 text-sm font-semibold text-gray-700 transition-colors hover:text-gray-950 peer-checked:bg-white peer-checked:text-green-900 peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-green-800">
            {option.label}
          </span>
        </label>
      ))}
    </fieldset>
  );

  if (variant === 'hero') {
    const cell =
      'flex min-w-0 flex-col justify-center rounded-xl border border-gray-300 bg-white px-4 py-2.5 focus-within:ring-2 focus-within:ring-green-800 lg:rounded-none lg:border-0 lg:border-l lg:border-gray-200 lg:first:border-l-0 lg:focus-within:ring-inset';
    const cellLabel = 'text-xs font-semibold text-gray-600';
    const cellControl =
      'mt-0.5 block h-7 w-full min-w-0 bg-transparent text-base text-gray-950 placeholder:text-gray-500 focus:outline-none';

    return (
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Search properties"
        className={`w-full max-w-4xl rounded-2xl bg-white p-3 shadow-xl ring-1 ring-black/5 sm:p-4 ${className}`}
      >
        {listingToggle}

        <div className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:gap-0 lg:overflow-hidden lg:rounded-xl lg:border lg:border-gray-300">
          <div className={cell}>
            <label htmlFor={id ?? fid('location')} className={cellLabel}>Location</label>
            <input
              id={id ?? fid('location')}
              placeholder="Area, city or address"
              value={filters.location ?? ''}
              onChange={e => setText('location', e.target.value)}
              autoComplete="off"
              className={cellControl}
            />
          </div>

          <div className={cell}>
            <label htmlFor={fid('type')} className={cellLabel}>Property type</label>
            <div className="relative">
              <select
                id={fid('type')}
                value={filters.propertyType ?? ''}
                onChange={e => setText('propertyType', e.target.value)}
                className={`${cellControl} appearance-none pr-6`}
              >
                <option value="">All types</option>
                {PROPERTY_TYPES.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            </div>
          </div>

          <div className={cell}>
            <label htmlFor={fid('price')} className={cellLabel}>Price</label>
            <div className="relative">
              <select
                id={fid('price')}
                value={priceRange}
                onChange={e => handlePriceRangeChange(e.target.value)}
                className={`${cellControl} appearance-none pr-6`}
              >
                <option value="">Any price</option>
                {PRICE_RANGES.map(range => (
                  <option key={range.value} value={range.value}>{range.label}</option>
                ))}
                <option value="custom">Custom range…</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            </div>
          </div>

          <div className="flex lg:border-l lg:border-gray-200 lg:p-1.5">
            <button
              type="submit"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-green-800 px-7 text-base font-semibold text-white transition-colors hover:bg-green-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 focus-visible:ring-offset-2 lg:w-auto"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
              Search
            </button>
          </div>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-5">
          <button
            type="button"
            aria-expanded={showAdvanced}
            aria-controls={fid('advanced')}
            onClick={() => setShowAdvanced(v => !v)}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-green-900 underline-offset-4 hover:underline"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            More filters
            {activeCount > 0 && (
              <Badge variant="secondary" aria-label={`${activeCount} active`}>
                {activeCount}
              </Badge>
            )}
          </button>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-gray-700 underline-offset-4 hover:text-gray-950 hover:underline"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Clear all
            </button>
          )}
        </div>

        {showAdvanced && (
          <div id={fid('advanced')} className="mt-2 border-t border-gray-200 pt-5">
            {advancedFields}
          </div>
        )}
      </form>
    );
  }

  if (variant === 'inline') {
    return (
      <Card className={`w-full max-w-4xl mx-auto bg-white border border-gray-200 shadow-sm ${className}`}>
        <CardContent className="p-4">
          <form onSubmit={handleSubmit} className="space-y-4" role="search" aria-label="Search properties">
            {listingToggle}
            <div className="flex flex-col gap-3 md:flex-row">
              <div className="relative flex-1 min-w-0">
                <label htmlFor={id ?? fid('location')} className="sr-only">Location</label>
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" aria-hidden="true" />
                <Input
                  id={id ?? fid('location')}
                  placeholder="Area, city or address, e.g. Lekki"
                  value={filters.location ?? ''}
                  onChange={e => setText('location', e.target.value)}
                  autoComplete="off"
                  className={`w-full pl-10 h-11 ${fieldClass}`}
                />
              </div>

              <div className="w-full min-w-0 md:w-48">
                <label htmlFor={fid('type')} className="sr-only">Property type</label>
                <select
                  id={fid('type')}
                  value={filters.propertyType ?? ''}
                  onChange={e => setText('propertyType', e.target.value)}
                  className={`${selectClass} h-11 px-3`}
                >
                  <option value="">All types</option>
                  {PROPERTY_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  aria-expanded={showAdvanced}
                  aria-controls={fid('advanced')}
                  onClick={() => setShowAdvanced(v => !v)}
                  className="flex-1 sm:flex-none h-11 flex items-center justify-center gap-2"
                >
                  <Filter className="h-4 w-4" aria-hidden="true" />
                  <span>Filters</span>
                  {activeCount > 0 && (
                    <Badge variant="secondary" className="ml-1" aria-label={`${activeCount} active`}>
                      {activeCount}
                    </Badge>
                  )}
                </Button>
                <Button type="submit" className="flex-1 sm:flex-none h-11 px-6 bg-emerald-700 hover:bg-emerald-800 text-white font-medium">
                  <Search className="h-4 w-4 mr-2" aria-hidden="true" />
                  Search
                </Button>
              </div>
            </div>

            {showAdvanced && (
              <div id={fid('advanced')} className="pt-4 border-t border-gray-200 space-y-6">
                {advancedFields}
                <div className="flex flex-col sm:flex-row justify-end gap-3">
                  {clearButton}
                  <Button type="submit" className="h-12 px-8 bg-emerald-700 hover:bg-emerald-800 text-white font-medium">
                    Show results
                  </Button>
                </div>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    );
  }

  // Sidebar variant: a single keyword box.
  return (
    <div className={`space-y-4 ${className}`}>
      <form onSubmit={handleSubmit} className="space-y-4" role="search" aria-label="Search properties">
        <div className="relative">
          <label htmlFor={id ?? fid('query')} className="sr-only">Search properties</label>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" aria-hidden="true" />
          <Input
            id={id ?? fid('query')}
            placeholder="Area, keyword or address"
            value={filters.query ?? ''}
            onChange={e => setText('query', e.target.value)}
            className={`pl-10 ${fieldClass}`}
          />
        </div>
        <Button type="submit" className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-medium">
          Search
        </Button>
      </form>
    </div>
  );
};

export default SearchForm;
