'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import PropertyCard from '@/components/PropertyCard';
import { ChevronLeft, ChevronRight, ArrowRight, Filter, RotateCw, Loader2 } from 'lucide-react';
import { useFeaturedListings, convertListingToProperty } from '@/hooks/useListings';
import { useSlowLoading, SLOW_LOADING_MESSAGE } from '@/hooks/useSlowLoading';
import { Listing, PaginatedResponse, Property } from '@/types';
import InstantLoadingLink from '@/components/ui/InstantLoadingLink';

interface FeaturedPropertiesProps {
  /** Listings rendered on the server from a cached copy, so there is no wait. */
  initialData?: PaginatedResponse<Listing> | null;
}

/** Keep 1–2 cards centred at a sensible width instead of stranded in a 3-column grid. */
const gridForCount = (count: number) => {
  if (count === 1) return 'grid grid-cols-1 max-w-md mx-auto';
  if (count === 2) return 'grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto';
  return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3';
};

const SectionShell = ({ children }: { children: React.ReactNode }) => (
  <section className="py-24 bg-gradient-to-br from-gray-50 to-white" aria-labelledby="featured-heading">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-12">
        <h2 id="featured-heading" className="text-4xl font-bold text-gray-900">Featured Properties</h2>
      </div>
      {children}
    </div>
  </section>
);

const FeaturedProperties = ({ initialData }: FeaturedPropertiesProps) => {
  const [currentPage, setCurrentPage] = useState(0);
  const { featuredListings, loading, fetching, error, refetch } = useFeaturedListings({ initialData });
  const slow = useSlowLoading(loading);
  
  // Convert backend listings to frontend Property format
  const properties: Property[] = featuredListings.map(listing => ({
    ...convertListingToProperty(listing),
    isFeatured: true // Mark as featured since these come from featured endpoint
  }));

  const itemsPerPage = 3;
  const totalPages = Math.ceil(properties.length / itemsPerPage);
  
  const getCurrentPageProperties = () => {
    const startIndex = currentPage * itemsPerPage;
    return properties.slice(startIndex, startIndex + itemsPerPage);
  };

  const nextPage = () => {
    setCurrentPage((prev) => (prev + 1) % totalPages);
  };

  const prevPage = () => {
    setCurrentPage((prev) => (prev - 1 + totalPages) % totalPages);
  };

  const viewAll = (
    <Button asChild size="lg" variant="outline" className="bg-white">
      <InstantLoadingLink href="/properties">
        Browse all properties
        <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
      </InstantLoadingLink>
    </Button>
  );

  if (loading) {
    return (
      <SectionShell>
        <p className="text-center text-lg text-gray-600 -mt-8 mb-10" role="status" aria-live="polite">
          {slow ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-700" aria-hidden="true" />
              {SLOW_LOADING_MESSAGE}
            </span>
          ) : (
            'Loading featured properties…'
          )}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="h-64 bg-gray-200 animate-pulse"></div>
              <div className="p-6 space-y-4">
                <div className="h-6 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
                <div className="h-8 bg-gray-200 rounded animate-pulse w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </SectionShell>
    );
  }

  if (error && properties.length === 0) {
    return (
      <SectionShell>
        <div role="alert" className="max-w-xl mx-auto text-center bg-white border border-gray-200 rounded-2xl p-8">
          <p className="text-lg font-semibold text-gray-900 mb-2">We couldn&apos;t load featured properties</p>
          <p className="text-gray-600 mb-6">
            Our listings server may still be waking up. Try again, or browse everything we have.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              onClick={() => refetch()}
              disabled={fetching}
              className="bg-emerald-700 hover:bg-emerald-800 text-white"
            >
              {fetching ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden="true" />
              ) : (
                <RotateCw className="h-4 w-4 mr-2" aria-hidden="true" />
              )}
              {fetching ? 'Trying again…' : 'Try again'}
            </Button>
            {viewAll}
          </div>
        </div>
      </SectionShell>
    );
  }

  if (properties.length === 0) {
    return null;
  }

  return (
    <section className="py-20 bg-gradient-to-br from-gray-50 to-white" aria-labelledby="featured-heading">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center space-x-2 bg-green-50 text-green-900 px-4 py-2 rounded-full text-sm font-medium mb-4">
            <Filter className="h-4 w-4" aria-hidden="true" />
            <span>Available listings</span>
          </div>
          
          <h2 id="featured-heading" className="text-4xl lg:text-5xl font-bold text-gray-900 mb-6">
            Explore properties in Lagos and Abuja
          </h2>
          
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Browse current listings and contact the team to arrange a viewing.
          </p>
        </motion.div>

        {/* Properties Grid */}
        <div className="relative">
          <div className="overflow-hidden">
            <motion.div
              key={`carousel-${currentPage}`}
              initial={{ x: 0 }}
              animate={{ x: 0 }}
              transition={{ 
                type: "spring",
                stiffness: 280,
                damping: 35,
                duration: 0.6
              }}
              className={`${gridForCount(properties.length)} gap-8 auto-rows-fr`}
            >
              {getCurrentPageProperties().map((property, index) => (
                <motion.div
                  key={property.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ 
                    duration: 0.4, 
                    delay: index * 0.1,
                    ease: "easeOut"
                  }}
                  className="h-full"
                >
                  <PropertyCard property={property} />
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* Navigation */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center mt-12 space-x-4">
              <Button
                variant="outline"
                size="sm"
                onClick={prevPage}
                aria-label="Previous featured properties"
                className="p-2 rounded-full hover:bg-green-50 hover:border-green-300 transition-all duration-300"
                disabled={currentPage === 0}
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>

              {/* Page Indicators */}
              <div className="flex space-x-2">
                {Array.from({ length: totalPages }, (_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentPage(i)}
                    aria-label={`Show featured properties, page ${i + 1} of ${totalPages}`}
                    aria-current={i === currentPage ? 'true' : undefined}
                    className={`w-3 h-3 rounded-full transition-all duration-300 ${
                      i === currentPage
                        ? 'bg-green-600 scale-125'
                        : 'bg-gray-300 hover:bg-green-300'
                    }`}
                  />
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={nextPage}
                aria-label="Next featured properties"
                className="p-2 rounded-full hover:bg-green-50 hover:border-green-300 transition-all duration-300"
                disabled={currentPage === totalPages - 1}
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>
          )}
        </div>

        {/* View All Properties CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-center mt-16"
        >
          <InstantLoadingLink href="/properties">
            <Button
              size="lg"
              className="bg-green-800 hover:bg-green-900 text-white px-8 py-4 rounded-full font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300"
            >
              View All Properties
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </InstantLoadingLink>
        </motion.div>
      </div>
    </section>
  );
};

export default FeaturedProperties;
