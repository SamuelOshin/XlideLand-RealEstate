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
  Home,
  Banknote,
  Filter,
  Bed,
  Bath,
  Square,
  SlidersHorizontal,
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

  if (variant === 'hero') {
    return (
      <Card className={`w-full max-w-5xl mx-auto bg-white/95 backdrop-blur-md border-0 shadow-2xl ${className}`}>
        <CardContent className="p-4 sm:p-6 lg:p-8">
          <form onSubmit={handleSubmit} className="space-y-6" role="search" aria-label="Search properties">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
              <div className="sm:col-span-2 space-y-2">
                <label htmlFor={id ?? fid('location')} className="text-sm font-medium text-gray-700">Location</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald-600" aria-hidden="true" />
                  <Input
                    id={id ?? fid('location')}
                    placeholder="Area, city or address, e.g. Lekki"
                    value={filters.location ?? ''}
                    onChange={e => setText('location', e.target.value)}
                    autoComplete="off"
                    className={`pl-10 h-12 sm:h-14 text-base ${fieldClass}`}
                  />
                </div>
              </div>

              <div className="space-y-2 min-w-0">
                <label htmlFor={fid('type')} className="text-sm font-medium text-gray-700">Property type</label>
                <div className="relative">
                  <Home className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald-600 pointer-events-none" aria-hidden="true" />
                  <select
                    id={fid('type')}
                    value={filters.propertyType ?? ''}
                    onChange={e => setText('propertyType', e.target.value)}
                    className={`${selectClass} pl-10 pr-8 h-12 sm:h-14 text-base appearance-none`}
                  >
                    <option value="">All types</option>
                    {PROPERTY_TYPES.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2 min-w-0">
                <label htmlFor={fid('price')} className="text-sm font-medium text-gray-700">Price range</label>
                <div className="relative">
                  <Banknote className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald-600 pointer-events-none" aria-hidden="true" />
                  <select
                    id={fid('price')}
                    value={priceRange}
                    onChange={e => handlePriceRangeChange(e.target.value)}
                    className={`${selectClass} pl-10 pr-8 h-12 sm:h-14 text-base appearance-none`}
                  >
                    <option value="">Any price</option>
                    {PRICE_RANGES.map(range => (
                      <option key={range.value} value={range.value}>{range.label}</option>
                    ))}
                    <option value="custom">Custom range…</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-4">
              <Button
                type="button"
                variant="ghost"
                aria-expanded={showAdvanced}
                aria-controls={fid('advanced')}
                onClick={() => setShowAdvanced(v => !v)}
                className="flex items-center gap-2 text-emerald-700 hover:text-emerald-800 h-12 px-4"
              >
                <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
                <span>More filters</span>
                {activeCount > 0 && (
                  <Badge variant="secondary" className="ml-1" aria-label={`${activeCount} active`}>
                    {activeCount}
                  </Badge>
                )}
              </Button>

              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                {clearButton}
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white px-8 py-4 h-12 sm:h-14 text-base font-medium shadow-lg hover:shadow-xl transition-all duration-300 w-full sm:w-auto min-w-[200px]"
                >
                  <Search className="h-5 w-5 mr-2" aria-hidden="true" />
                  Search properties
                </Button>
              </div>
            </div>

            {showAdvanced && (
              <div id={fid('advanced')} className="pt-6 border-t border-gray-200">
                {advancedFields}
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    );
  }

  if (variant === 'inline') {
    return (
      <Card className={`w-full max-w-4xl mx-auto bg-white border border-gray-200 shadow-sm ${className}`}>
        <CardContent className="p-4">
          <form onSubmit={handleSubmit} className="space-y-4" role="search" aria-label="Search properties">
            <div className="flex flex-col sm:flex-row gap-3">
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

              <div className="w-full sm:w-48 min-w-0">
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
