'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import PropertyCard from '@/components/PropertyCard';
import InstantLoadingLink from '@/components/ui/InstantLoadingLink';
import { listingsAPI } from '@/lib/api';
import { convertListingToProperty } from '@/hooks/useListings';
import { propertiesHref } from '@/lib/listingFilters';
import { Listing, Property } from '@/types';
import { ArrowRight } from 'lucide-react';

interface SimilarPropertiesProps {
  property: Property;
  className?: string;
}

const MAX_SHOWN = 3;

/**
 * Other listings matching the same property type first, falling back to the
 * same city (or latest active listings) when a property type is unique.
 */
const SimilarProperties: React.FC<SimilarPropertiesProps> = ({ property, className = '' }) => {
  const { data } = useQuery({
    queryKey: ['similar-listings', property.id, property.property_type, property.location.city],
    queryFn: async () => {
      const byType = (await listingsAPI.getListings({
        property_type: property.property_type,
        ordering: '-list_date',
        limit: MAX_SHOWN + 1,
      })) as { results: Listing[] };

      const typeMatches = (byType.results ?? []).filter(
        (listing) => Number(listing.id) !== property.id
      );
      if (typeMatches.length >= MAX_SHOWN) {
        return { listings: typeMatches.slice(0, MAX_SHOWN), matchedBy: 'type' as const };
      }

      const byCity = (await listingsAPI.getListings({
        search: property.location.city,
        ordering: '-list_date',
        limit: MAX_SHOWN + 2,
      })) as { results: Listing[] };

      const seen = new Set<number>([property.id, ...typeMatches.map((l) => Number(l.id))]);
      const combined = [...typeMatches];
      for (const item of byCity.results ?? []) {
        const id = Number(item.id);
        if (!seen.has(id)) {
          seen.add(id);
          combined.push(item);
        }
        if (combined.length >= MAX_SHOWN) break;
      }

      if (combined.length > 0) {
        return {
          listings: combined,
          matchedBy: typeMatches.length > 0 ? ('type' as const) : ('city' as const),
        };
      }

      const recent = (await listingsAPI.getListings({
        ordering: '-list_date',
        limit: MAX_SHOWN + 1,
      })) as { results: Listing[] };

      return {
        listings: (recent.results ?? []).filter((l) => Number(l.id) !== property.id).slice(0, MAX_SHOWN),
        matchedBy: 'recent' as const,
      };
    },
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });

  const similar = (data?.listings ?? []).map(convertListingToProperty);
  if (similar.length === 0) return null;

  const headingText =
    data?.matchedBy === 'type'
      ? 'Similar properties'
      : data?.matchedBy === 'city'
      ? `More properties in ${property.location.city}`
      : 'Explore other listings';

  const viewAllHref =
    data?.matchedBy === 'type' && property.property_type
      ? propertiesHref({ propertyType: property.property_type })
      : data?.matchedBy === 'city' && property.location.city
      ? propertiesHref({ location: property.location.city })
      : '/properties';

  const viewAllLabel =
    data?.matchedBy === 'type' && property.property_type
      ? `All ${property.property_type}s`
      : data?.matchedBy === 'city' && property.location.city
      ? `All in ${property.location.city}`
      : 'Browse all properties';

  return (
    <section className={className} aria-labelledby="similar-heading">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-800">
            Continue exploring
          </p>
          <h2 id="similar-heading" className="mt-1 text-2xl font-bold text-gray-950">
            {headingText}
          </h2>
        </div>
        <InstantLoadingLink
          href={viewAllHref}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-800 underline-offset-4 hover:text-green-900 hover:underline"
        >
          {viewAllLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </InstantLoadingLink>
      </div>
      <div
        className={`grid grid-cols-1 gap-6 ${
          similar.length === 2 ? 'md:grid-cols-2' : similar.length >= 3 ? 'md:grid-cols-2 lg:grid-cols-3' : ''
        }`}
      >
        {similar.map((item) => (
          <PropertyCard key={item.id} property={item} />
        ))}
      </div>
    </section>
  );
};

export default SimilarProperties;
