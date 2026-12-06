/**
 * Property search filters, shared by the search forms, the /properties URL
 * and the listings API request.
 *
 * The URL is the source of truth so a search can be shared, bookmarked,
 * refreshed, and undone with the browser's back button.
 */

export interface SearchFilters {
  /** Free-text keywords (title, description, address). */
  query?: string;
  /** City, neighbourhood or address text. */
  location?: string;
  propertyType?: string;
  listingType?: ListingType;
  minPrice?: number;
  maxPrice?: number;
  /** "At least" counts, e.g. 3 means 3+. */
  bedrooms?: number;
  bathrooms?: number;
  minArea?: number;
  maxArea?: number;
}

export const LISTING_TYPES = [
  { value: 'sale', label: 'For sale' },
  { value: 'rent', label: 'For rent' },
] as const;

export type ListingType = (typeof LISTING_TYPES)[number]['value'];

export type SortOption = 'newest' | 'price-low' | 'price-high' | 'bedrooms' | 'area' | 'featured';

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price-low', label: 'Price: low to high' },
  { value: 'price-high', label: 'Price: high to low' },
  { value: 'bedrooms', label: 'Most bedrooms' },
  { value: 'area', label: 'Largest area' },
  { value: 'featured', label: 'Featured first' },
];

const SORT_TO_ORDERING: Record<SortOption, string> = {
  newest: '-list_date',
  'price-low': 'price',
  'price-high': '-price',
  bedrooms: '-bedrooms',
  area: '-sqft',
  featured: '-is_featured',
};

export const PROPERTY_TYPES: { value: string; label: string }[] = [
  { value: 'house', label: 'House' },
  { value: 'apartment', label: 'Apartment' },
  { value: 'condo', label: 'Condo' },
  { value: 'townhouse', label: 'Townhouse' },
  { value: 'villa', label: 'Villa' },
  { value: 'penthouse', label: 'Penthouse' },
  { value: 'loft', label: 'Loft' },
  { value: 'commercial', label: 'Commercial' },
];

const TEXT_KEYS = ['query', 'location', 'propertyType'] as const;
const NUMBER_KEYS = ['minPrice', 'maxPrice', 'bedrooms', 'bathrooms', 'minArea', 'maxArea'] as const;

/** URL query-string names, kept short and readable. */
const URL_KEYS: Record<keyof SearchFilters, string> = {
  query: 'q',
  location: 'location',
  propertyType: 'type',
  listingType: 'listing_type',
  minPrice: 'min_price',
  maxPrice: 'max_price',
  bedrooms: 'beds',
  bathrooms: 'baths',
  minArea: 'min_sqft',
  maxArea: 'max_sqft',
};

/** A positive finite number, or undefined. Zero means "any" for every filter here. */
export function toPositiveNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = typeof value === 'number' ? value : Number(String(value).replace(/[,\s₦]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/** Drop empty values so "no filter" is always represented the same way. */
export function cleanFilters(filters: SearchFilters): SearchFilters {
  const out: SearchFilters = {};
  for (const key of TEXT_KEYS) {
    const v = filters[key]?.trim();
    if (v) out[key] = v;
  }
  for (const key of NUMBER_KEYS) {
    const v = toPositiveNumber(filters[key]);
    if (v !== undefined) out[key] = v;
  }
  if (filters.listingType === 'sale' || filters.listingType === 'rent') {
    out.listingType = filters.listingType;
  }
  // A reversed range is almost always a typo; swap rather than return nothing.
  if (out.minPrice && out.maxPrice && out.minPrice > out.maxPrice) {
    [out.minPrice, out.maxPrice] = [out.maxPrice, out.minPrice];
  }
  if (out.minArea && out.maxArea && out.minArea > out.maxArea) {
    [out.minArea, out.maxArea] = [out.maxArea, out.minArea];
  }
  return out;
}

export function countActiveFilters(filters: SearchFilters): number {
  return Object.keys(cleanFilters(filters)).length;
}

type ParamsLike = { get(name: string): string | null };

export function filtersFromSearchParams(params: ParamsLike): SearchFilters {
  const raw: SearchFilters = {};
  for (const key of TEXT_KEYS) {
    const v = params.get(URL_KEYS[key]);
    if (v) raw[key] = v;
  }
  for (const key of NUMBER_KEYS) {
    const v = toPositiveNumber(params.get(URL_KEYS[key]));
    if (v !== undefined) raw[key] = v;
  }
  const listingType = params.get(URL_KEYS.listingType);
  if (listingType === 'sale' || listingType === 'rent') raw.listingType = listingType;
  return cleanFilters(raw);
}

export function sortFromSearchParams(params: ParamsLike): SortOption {
  const v = params.get('sort');
  return SORT_OPTIONS.some(o => o.value === v) ? (v as SortOption) : 'newest';
}

/** Build the /properties query string (without the leading "?"). */
export function toSearchQueryString(filters: SearchFilters, sort: SortOption = 'newest'): string {
  const clean = cleanFilters(filters);
  const params = new URLSearchParams();
  (Object.keys(URL_KEYS) as (keyof SearchFilters)[]).forEach(key => {
    const v = clean[key];
    if (v !== undefined) params.set(URL_KEYS[key], String(v));
  });
  if (sort !== 'newest') params.set('sort', sort);
  return params.toString();
}

export function propertiesHref(filters: SearchFilters, sort: SortOption = 'newest'): string {
  const qs = toSearchQueryString(filters, sort);
  return qs ? `/properties?${qs}` : '/properties';
}

/**
 * Parameters for GET /api/listings/.
 * Location and keywords both go to the backend's text search, which requires
 * every word to match somewhere in title, description, address, city, state
 * or neighbourhood.
 */
export function toListingApiParams(filters: SearchFilters, sort: SortOption = 'newest'): Record<string, string> {
  const clean = cleanFilters(filters);
  const params: Record<string, string> = { ordering: SORT_TO_ORDERING[sort] };
  const search = [clean.location, clean.query].filter(Boolean).join(' ');
  if (search) params.search = search;
  if (clean.propertyType) params.property_type = clean.propertyType;
  if (clean.listingType) params.listing_type = clean.listingType;
  if (clean.minPrice) params.min_price = String(clean.minPrice);
  if (clean.maxPrice) params.max_price = String(clean.maxPrice);
  if (clean.bedrooms) params.min_bedrooms = String(clean.bedrooms);
  if (clean.bathrooms) params.min_bathrooms = String(clean.bathrooms);
  if (clean.minArea) params.min_sqft = String(clean.minArea);
  if (clean.maxArea) params.max_sqft = String(clean.maxArea);
  return params;
}

const naira = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** Short human labels for the active-filter chips, keyed by filter. */
export function describeFilters(filters: SearchFilters): { key: keyof SearchFilters; label: string }[] {
  const clean = cleanFilters(filters);
  const out: { key: keyof SearchFilters; label: string }[] = [];
  if (clean.location) out.push({ key: 'location', label: clean.location });
  if (clean.query) out.push({ key: 'query', label: `“${clean.query}”` });
  if (clean.propertyType) {
    const type = PROPERTY_TYPES.find(t => t.value === clean.propertyType);
    out.push({ key: 'propertyType', label: type?.label ?? clean.propertyType });
  }
  if (clean.listingType) {
    const type = LISTING_TYPES.find(t => t.value === clean.listingType);
    if (type) out.push({ key: 'listingType', label: type.label });
  }
  if (clean.minPrice) out.push({ key: 'minPrice', label: `From ${naira.format(clean.minPrice)}` });
  if (clean.maxPrice) out.push({ key: 'maxPrice', label: `Up to ${naira.format(clean.maxPrice)}` });
  if (clean.bedrooms) out.push({ key: 'bedrooms', label: `${clean.bedrooms}+ bed` });
  if (clean.bathrooms) out.push({ key: 'bathrooms', label: `${clean.bathrooms}+ bath` });
  if (clean.minArea) out.push({ key: 'minArea', label: `From ${clean.minArea.toLocaleString('en-NG')} sq ft` });
  if (clean.maxArea) out.push({ key: 'maxArea', label: `Up to ${clean.maxArea.toLocaleString('en-NG')} sq ft` });
  return out;
}
