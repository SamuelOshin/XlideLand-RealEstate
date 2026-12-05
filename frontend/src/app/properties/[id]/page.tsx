'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { notFound } from 'next/navigation';
import InstantLoadingLink from '@/components/ui/InstantLoadingLink';
import { useListing, convertListingToProperty } from '@/hooks/useListings';
import { whatsApp } from '@/lib/whatsapp';
import { Property, PropertyFeature } from '@/types';
import { useSavedProperty } from '@/hooks/useSavedProperty';
import { formatNaira, formatNairaPerSqft } from '@/lib/currency';
import { propertiesHref } from '@/lib/listingFilters';
import RealtorCard from '@/components/property/RealtorCard';
import PropertyInquiryForm from '@/components/property/PropertyInquiryForm';
import SimilarProperties from '@/components/property/SimilarProperties';
import { useSlowLoading, SLOW_LOADING_MESSAGE } from '@/hooks/useSlowLoading';
import { toast } from 'sonner';
import { 
  Heart,
  Share2,
  MapPin,
  Bed,
  Bath,
  Square,
  Calendar,
  Phone,
  ChevronLeft,
  ChevronRight,
  Home,
  ChevronRight as BreadcrumbChevron,
  Check,
  Car,
  Shield,
  Camera,
  Play,
  Clock,
  X,
  MessageSquare,
  AlertCircle,
  Loader2,
  ArrowRight,
  Building2,
  Layers,
} from 'lucide-react';
import Link from 'next/link';

interface PropertyDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

const PropertyDetailPage = ({ params }: PropertyDetailPageProps) => {
  const [listingId, setListingId] = useState<number | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [invalidId, setInvalidId] = useState(false);
  const inquiryRef = useRef<HTMLFormElement>(null);

  // Extract the ID from params Promise
  useEffect(() => {
    const resolveParams = async () => {
      const resolvedParams = await params;
      const id = Number(resolvedParams.id);
      if (Number.isInteger(id) && id > 0) {
        setListingId(id);
      } else {
        setInvalidId(true);
      }
    };
    resolveParams();
  }, [params]);

  // Fetch listing data from backend
  const { listing, loading, error } = useListing(listingId);
  // Convert listing to property format for this component
  const property: Property | null = listing ? convertListingToProperty(listing) : null;
  const saved = useSavedProperty(listingId);
  const slowLoading = useSlowLoading(loading || !listingId);

  const scrollToInquiry = useCallback(() => {
    const form = inquiryRef.current;
    if (!form) return;
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    form.querySelector<HTMLElement>('input, textarea')?.focus({ preventScroll: true });
  }, []);

  const handleShare = useCallback(async () => {
    if (!property) return;
    const url = window.location.href;
    const shareData = { title: property.title, text: `${property.title} on XlideLand`, url };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success('Link copied', { description: 'Paste it anywhere to share this property.' });
    } catch (err) {
      // Closing the native share sheet is not an error.
      if ((err as DOMException)?.name === 'AbortError') return;
      toast.error("Couldn't share this property", { description: url });
    }
  }, [property]);

  if (invalidId) {
    notFound();
  }

  // Show loading state
  if (loading || !listingId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center max-w-sm" role="status" aria-live="polite">
          <Loader2 className="h-12 w-12 text-emerald-700 animate-spin mx-auto mb-4" aria-hidden="true" />
          <p className="text-gray-700">
            {slowLoading ? SLOW_LOADING_MESSAGE : 'Loading property details…'}
          </p>
          {slowLoading && (
            <Link href="/properties" className="mt-4 inline-block text-sm font-medium text-emerald-800 underline underline-offset-4">
              Back to all properties
            </Link>
          )}
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    // A listing that doesn't exist (or was unpublished) is a 404, not a failure.
    if (/404|not found/i.test(error)) {
      notFound();
    }
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div role="alert" className="text-center max-w-md">
          <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">We couldn&apos;t load this property</h1>
          <p className="text-gray-600 mb-6">
            Check your connection and try again. If our server has been idle it can take up to a minute to wake up.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={() => window.location.reload()} className="bg-emerald-700 hover:bg-emerald-800 text-white">
              Try again
            </Button>
            <Button asChild variant="outline">
              <Link href="/properties">Browse all properties</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Show not found if no property
  if (!property) {
    notFound();
  }

  const handleImageNavigation = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      setCurrentImageIndex(prev => 
        prev === 0 ? property.images.length - 1 : prev - 1
      );
    } else {
      setCurrentImageIndex(prev => 
        prev === property.images.length - 1 ? 0 : prev + 1
      );
    }
  };

  const pricePerSqft = formatNairaPerSqft(property.price, property.area);
  const parkingSpaces = property.parking_spaces || property.garage || 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Gallery Modal */}
      {isGalleryOpen && property.images.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center"
        >
          <div className="relative w-full h-full flex items-center justify-center">
            <button
              type="button"
              onClick={() => setIsGalleryOpen(false)}
              aria-label="Close property gallery"
              className="absolute top-6 right-6 text-white hover:text-gray-300 z-10"
            >
              <X className="h-8 w-8" aria-hidden="true" />
            </button>
            
            <button
              type="button"
              onClick={() => handleImageNavigation('prev')}
              aria-label="Previous property photo"
              className="absolute left-6 text-white hover:text-gray-300 z-10"
            >
              <ChevronLeft className="h-12 w-12" aria-hidden="true" />
            </button>
            
            <img
              src={property.images[currentImageIndex]}
              alt={`${property.title} - Image ${currentImageIndex + 1}`}
              className="max-w-full max-h-full object-contain"
            />
            
            <button
              type="button"
              onClick={() => handleImageNavigation('next')}
              aria-label="Next property photo"
              className="absolute right-6 text-white hover:text-gray-300 z-10"
            >
              <ChevronRight className="h-12 w-12" aria-hidden="true" />
            </button>
            
            <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 text-white">
              {currentImageIndex + 1} / {property.images.length}
            </div>
          </div>
        </motion.div>
      )}

      {/* Premium Property Banner */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative bg-gradient-to-br from-green-800 via-green-900 to-gray-950 text-white overflow-hidden"
      >
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0 bg-[url('/img/world-map-dotted.svg')] bg-center bg-no-repeat bg-cover"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-10 lg:pt-28 lg:pb-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 lg:gap-8">
            <div className="flex-1 order-2 lg:order-1">
              <nav className="flex items-center space-x-2 text-emerald-100 text-sm mb-4 lg:mb-6">
                <InstantLoadingLink href="/" className="hover:text-white transition-colors">
                  <Home className="h-4 w-4" />
                </InstantLoadingLink>
                <BreadcrumbChevron className="h-4 w-4" />
                <InstantLoadingLink href="/properties" className="hover:text-white transition-colors">
                  Properties
                </InstantLoadingLink>
                <BreadcrumbChevron className="h-4 w-4" />
                <span className="text-white font-medium truncate">
                  {property.title}
                </span>
              </nav>
              
              {/* Mobile-optimized badges */}
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/30 text-xs">
                  {property.category?.name || property.property_type}
                </Badge>
                <Badge variant="outline" className="border-white/50 text-white hover:bg-white/10 text-xs">
                  For {property.listing_type}
                </Badge>
                {property.isFeatured && (
                  <Badge className="border border-amber-300 bg-amber-100 text-amber-950 text-xs">
                    Featured
                  </Badge>
                )}
                <Badge className="bg-emerald-500/30 text-white border-emerald-300 text-xs">
                  Listed {new Date(property.createdAt).toLocaleDateString('en-NG')}
                </Badge>
              </div>
              
              <h1 className="text-3xl lg:text-4xl xl:text-5xl font-bold mb-4 leading-tight">
                {property.title}
              </h1>
              
              <div className="flex items-start lg:items-center text-emerald-100 mb-6">
                <MapPin className="h-5 w-5 mr-2 mt-0.5 lg:mt-0 flex-shrink-0" />
                <span className="text-base lg:text-lg">
                  {property.location.address}, {property.location.city}, {property.location.state} {property.location.zipCode}
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="text-center">
                  <div className="flex items-center justify-center mb-1">
                    <Bed className="h-5 w-5 mr-2" />
                    <span className="text-2xl font-bold">{property.bedrooms}</span>
                  </div>
                  <div className="text-emerald-100 text-sm">Bedrooms</div>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center mb-1">
                    <Bath className="h-5 w-5 mr-2" />
                    <span className="text-2xl font-bold">{property.bathrooms}</span>
                  </div>
                  <div className="text-emerald-100 text-sm">Bathrooms</div>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center mb-1">
                    <Square className="h-5 w-5 mr-2" />
                    <span className="text-xl lg:text-2xl font-bold">{property.area.toLocaleString()}</span>
                  </div>
                  <div className="text-emerald-100 text-sm">Sq Ft</div>
                </div>
                {parkingSpaces > 0 && (
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1">
                      <Car className="h-5 w-5 mr-2" aria-hidden="true" />
                      <span className="text-2xl font-bold">{parkingSpaces}</span>
                    </div>
                    <div className="text-emerald-100 text-sm">Parking</div>
                  </div>
                )}
              </div>
            </div>

            <div className="order-1 lg:order-2 lg:text-right">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 lg:p-6 mb-6">
                <div className="text-4xl lg:text-5xl xl:text-6xl font-bold mb-2">
                  {formatNaira(property.price)}
                </div>
                {pricePerSqft && (
                  <div className="text-emerald-100 text-base lg:text-lg mb-4">
                    {pricePerSqft}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-4">
                <Button
                  onClick={saved.toggle}
                  disabled={saved.isBusy}
                  aria-pressed={saved.isSaved}
                  className={`group relative overflow-hidden transition-all duration-300 disabled:opacity-80 ${
                    saved.isSaved
                      ? 'bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white shadow-lg hover:shadow-xl' 
                      : 'bg-gradient-to-r from-white/20 to-white/10 hover:from-white/30 hover:to-white/20 text-white border border-white/30 hover:border-white/50 backdrop-blur-sm shadow-lg hover:shadow-xl'
                  }`}
                  size="lg"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12 transform translate-x-full group-hover:translate-x-[-100%] transition-transform duration-700"></div>
                  {saved.isBusy ? (
                    <Loader2 className="h-5 w-5 mr-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <Heart className={`h-5 w-5 mr-3 transition-all duration-300 ${saved.isSaved ? 'fill-current scale-110' : 'group-hover:scale-110'}`} aria-hidden="true" />
                  )}
                  <span className="font-semibold">
                    {saved.isSaved ? 'Saved' : 'Save property'}
                  </span>
                </Button>
                
                <Button 
                  className="group relative overflow-hidden bg-white text-emerald-700 hover:text-emerald-800 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02]"
                  size="lg"
                  onClick={scrollToInquiry}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-50 to-green-50 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <Phone className="h-5 w-5 mr-3 transition-all duration-300 group-hover:scale-110 group-hover:rotate-12" />
                  <span className="font-semibold relative z-10">Contact agent</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-100/20 to-transparent -skew-x-12 transform translate-x-full group-hover:translate-x-[-100%] transition-transform duration-700"></div>
                </Button>
                
                <Button 
                  className="group relative overflow-hidden bg-green-800 text-white hover:bg-green-900 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02]"
                  size="lg"
                  onClick={() => whatsApp.inquireAboutProperty(property.title, property.id)}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-green-400/20 to-green-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <MessageSquare className="h-5 w-5 mr-3 transition-all duration-300 group-hover:scale-110 group-hover:rotate-12" />
                  <span className="font-semibold relative z-10">WhatsApp Now</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12 transform translate-x-full group-hover:translate-x-[-100%] transition-transform duration-700"></div>
                </Button>
                
                <Button 
                  onClick={handleShare}
                  className="group relative overflow-hidden border-2 border-white/40 text-white hover:border-white/60 bg-white/10 hover:bg-white/20 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300"
                  size="lg"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/5 to-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <Share2 className="h-5 w-5 mr-3 transition-all duration-300 group-hover:scale-110 group-hover:rotate-12" />
                  <span className="font-semibold relative z-10">Share property</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12 transform translate-x-full group-hover:translate-x-[-100%] transition-transform duration-700"></div>
                </Button>

              </div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-8 fill-gray-50">
            <path d="M0,120 C150,60 350,0 600,20 C850,40 1050,100 1200,60 L1200,120 Z"></path>
          </svg>
        </div>
      </motion.section>

      {/* Premium Image Gallery */}
      {property.images.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="relative -mt-4 mb-8"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ">
            <div className="bg-white rounded-3xl overflow-hidden shadow-xl border border-gray-100">
              {/* Mobile-first responsive grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 h-96 md:h-[500px]">
                <div
                  className="col-span-1 sm:col-span-2 lg:col-span-2 relative cursor-pointer group overflow-hidden rounded-2xl"
                  onClick={() => setIsGalleryOpen(true)}
                >
                  <img
                    src={property.images[0]}
                    alt={property.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="absolute bottom-4 left-4 bg-emerald-600/90 backdrop-blur-sm text-white px-4 py-2 rounded-xl text-sm font-medium">
                    <Camera className="h-4 w-4 inline mr-2" aria-hidden="true" />
                    {property.images.length} {property.images.length === 1 ? 'Photo' : 'Photos'}
                  </div>
                  <div className="absolute top-4 right-4 bg-white/20 backdrop-blur-sm text-white px-3 py-1 rounded-lg text-sm opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="h-4 w-4 inline mr-1" aria-hidden="true" />
                    View Gallery
                  </div>
                </div>

                <div className="hidden md:block col-span-2">
                  <div className="grid grid-cols-2 gap-3 h-full">
                    {property.images.slice(1, 5).map((image: string, index: number) => (
                      <div
                        key={index}
                        className={`relative cursor-pointer group overflow-hidden rounded-xl ${
                          index === 1 ? 'rounded-tr-2xl' : index === 3 ? 'rounded-br-2xl' : ''
                        }`}
                        onClick={() => {
                          setCurrentImageIndex(index + 1);
                          setIsGalleryOpen(true);
                        }}
                      >
                        <img
                          src={image}
                          alt={`${property.title} - ${index + 2}`}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-300"></div>
                        {index === 3 && property.images.length > 5 && (
                          <div className="absolute inset-0 bg-emerald-600/90 backdrop-blur-sm flex flex-col items-center justify-center text-white font-semibold">
                            <span className="text-2xl font-bold">+{property.images.length - 5}</span>
                            <span className="text-sm">More Photos</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.section>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
          {/* Left 2/3 Editorial Property Sections */}
          <div className="xl:col-span-2 space-y-6">
            {/* Overview & Highlights */}
            <section className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm" aria-labelledby="overview-heading">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-800">
                Property overview
              </p>
              <h2 id="overview-heading" className="mt-1 text-2xl font-bold text-gray-950">
                About this property
              </h2>
              <p className="mt-4 text-base leading-relaxed text-gray-700">
                {property.description}
              </p>

              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-gray-100">
                <div className="rounded-xl bg-stone-50 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
                    <Building2 className="h-4 w-4 text-green-800" aria-hidden="true" />
                    <span>Type</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold capitalize text-gray-950">
                    {property.property_type}
                  </p>
                </div>
                <div className="rounded-xl bg-stone-50 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
                    <Home className="h-4 w-4 text-green-800" aria-hidden="true" />
                    <span>Status</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-gray-950">
                    For {property.listing_type === 'rent' ? 'Rent' : 'Sale'}
                  </p>
                </div>
                <div className="rounded-xl bg-stone-50 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
                    <Calendar className="h-4 w-4 text-green-800" aria-hidden="true" />
                    <span>Year built</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-gray-950">
                    {property.year_built || 'Not specified'}
                  </p>
                </div>
                <div className="rounded-xl bg-stone-50 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
                    <Layers className="h-4 w-4 text-green-800" aria-hidden="true" />
                    <span>Floors</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-gray-950">
                    {property.floors || 1}
                  </p>
                </div>
              </div>
            </section>

            {/* Amenities & Features */}
            <section className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm" aria-labelledby="features-heading">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-800">
                    Amenities
                  </p>
                  <h2 id="features-heading" className="mt-1 text-2xl font-bold text-gray-950">
                    Features &amp; inclusions
                  </h2>
                </div>
                {property.features.length > 0 && (
                  <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-900">
                    {property.features.length} included
                  </span>
                )}
              </div>

              {property.features.length > 0 ? (
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {property.features.map((feature: PropertyFeature, index: number) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 rounded-xl border border-gray-200 bg-stone-50/70 px-4 py-3"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-800">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-medium text-gray-900">{feature.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-xl border border-dashed border-gray-300 p-6 text-center">
                  <p className="text-gray-700 mb-3">
                    Features haven&apos;t been itemized for this property yet.
                  </p>
                  <button
                    type="button"
                    onClick={scrollToInquiry}
                    className="text-sm font-semibold text-green-800 underline underline-offset-4 hover:text-green-900"
                  >
                    Ask the advisor what&apos;s included
                  </button>
                </div>
              )}
            </section>

            {/* Specifications & Financial Details */}
            <section className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm" aria-labelledby="specs-heading">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-800">
                Specifications
              </p>
              <h2 id="specs-heading" className="mt-1 text-2xl font-bold text-gray-950">
                Property &amp; financial details
              </h2>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-stone-50/50 px-4">
                  <div className="flex items-center justify-between py-3 text-sm">
                    <dt className="text-gray-600">Property type</dt>
                    <dd className="font-semibold capitalize text-gray-950">{property.property_type}</dd>
                  </div>
                  <div className="flex items-center justify-between py-3 text-sm">
                    <dt className="text-gray-600">Bedrooms</dt>
                    <dd className="font-semibold text-gray-950">{property.bedrooms}</dd>
                  </div>
                  <div className="flex items-center justify-between py-3 text-sm">
                    <dt className="text-gray-600">Bathrooms</dt>
                    <dd className="font-semibold text-gray-950">{property.bathrooms}</dd>
                  </div>
                  <div className="flex items-center justify-between py-3 text-sm">
                    <dt className="text-gray-600">Living area</dt>
                    <dd className="font-semibold text-gray-950">{property.area.toLocaleString('en-NG')} sq ft</dd>
                  </div>
                  <div className="flex items-center justify-between py-3 text-sm">
                    <dt className="text-gray-600">Parking spaces</dt>
                    <dd className="font-semibold text-gray-950">{parkingSpaces}</dd>
                  </div>
                </dl>

                <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-stone-50/50 px-4">
                  <div className="flex items-center justify-between py-3 text-sm">
                    <dt className="text-gray-600">Asking price</dt>
                    <dd className="font-semibold text-gray-950">
                      {formatNaira(property.price)}
                      {property.listing_type === 'rent' ? ' /month' : ''}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3 text-sm">
                    <dt className="text-gray-600">Price per sq ft</dt>
                    <dd className="font-semibold text-gray-950">{pricePerSqft || 'Not available'}</dd>
                  </div>
                  <div className="flex items-center justify-between py-3 text-sm">
                    <dt className="text-gray-600">Service / HOA fee</dt>
                    <dd className="font-semibold text-gray-950">
                      {property.hoa_fee ? `${formatNaira(property.hoa_fee)}/month` : 'Not provided'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3 text-sm">
                    <dt className="text-gray-600">Cooling</dt>
                    <dd className="font-semibold capitalize text-gray-950">{property.cooling || 'Central'}</dd>
                  </div>
                  <div className="flex items-center justify-between py-3 text-sm">
                    <dt className="text-gray-600">Listing reference</dt>
                    <dd className="font-semibold text-gray-950">#{property.id}</dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* Location & Neighbourhood */}
            <section className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm" aria-labelledby="location-heading">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-800">
                Location
              </p>
              <h2 id="location-heading" className="mt-1 text-2xl font-bold text-gray-950">
                Neighbourhood &amp; address
              </h2>

              <div className="mt-5 flex flex-col gap-5 rounded-xl border border-gray-200 bg-stone-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-green-800 shadow-sm">
                    <MapPin className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-950">
                      {property.location.neighborhood || property.location.city}
                    </h3>
                    <p className="mt-1 text-sm text-gray-700">
                      {property.location.address}, {property.location.city}, {property.location.state}{' '}
                      {property.location.zipCode}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <Link
                    href={propertiesHref({ location: property.location.city })}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50"
                  >
                    More in {property.location.city}
                    <ArrowRight className="h-4 w-4 text-green-800" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={scrollToInquiry}
                    className="inline-flex min-h-10 items-center rounded-lg bg-green-800 px-4 text-sm font-semibold text-white hover:bg-green-900"
                  >
                    Arrange viewing
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Right 1/3 Sticky Advisor & Inquiry Sidebar */}
          <aside className="space-y-6 xl:sticky xl:top-24" aria-label="Property advisor and inquiry form">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
              <RealtorCard
                realtor={property.realtor}
                listingId={property.id}
                listingTitle={property.title}
              />
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 border-t-4 border-t-green-800">
              <div className="flex items-start gap-3 mb-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-800">
                  <MessageSquare className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="request-information" className="text-xl font-bold text-gray-950">
                    Request information
                  </h2>
                  <p className="mt-0.5 text-sm text-gray-600">
                    Ask about availability, pricing, or arrange a viewing.
                  </p>
                </div>
              </div>

              <PropertyInquiryForm
                ref={inquiryRef}
                listingId={property.id}
                listingTitle={property.title}
                replierName={property.realtor?.name ? property.realtor.name.split(' ')[0] : undefined}
              />

              <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-600">
                <span className="inline-flex items-center gap-1">
                  <Shield className="h-3.5 w-3.5 text-green-800" aria-hidden="true" />
                  Secure &amp; private
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-green-800" aria-hidden="true" />
                  Direct team reply
                </span>
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3.5 w-3.5 text-green-800" aria-hidden="true" />
                  No spam
                </span>
              </div>
            </div>
          </aside>
        </div>

        {/* Full-Width Related Listings */}
        <SimilarProperties
          property={property}
          className="mt-10 bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-200"
        />
      </div>
    </div>
  );
};

export default PropertyDetailPage;
