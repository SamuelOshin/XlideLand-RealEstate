'use client';

import React, { useState } from 'react';
import SafeImage from '@/components/ui/SafeImage';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Tooltip from '@/components/ui/tooltip';
import InstantLoadingLink from '@/components/ui/InstantLoadingLink';
import { toast } from 'sonner';
import {
  MapPin,
  Bed,
  Bath,
  Square,
  Calendar,
  Phone,
  Mail,
  Car,
  Heart,
  Share2,
} from 'lucide-react';
import { Property } from '@/types';
import { formatNaira } from '@/lib/currency';
import { useSavedProperty } from '@/hooks/useSavedProperty';

interface PropertyCardProps {
  property: Property;
  variant?: 'default' | 'featured' | 'compact';
  viewMode?: 'grid' | 'list';
}

const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  variant = 'default',
  viewMode = 'grid',
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const saved = useSavedProperty(property.id);
  const propertyImages = property.images || [];

  const formatArea = (area: number) => new Intl.NumberFormat('en-NG').format(area);

  const isValidUrl = (string: string): boolean => {
    try {
      const url = new URL(string);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const getImageUrl = () => {
    if (propertyImages && propertyImages.length > 0) {
      const mainPhoto = propertyImages[0];
      if (mainPhoto && isValidUrl(mainPhoto)) {
        return mainPhoto;
      }
      if (mainPhoto && !mainPhoto.startsWith('http')) {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://127.0.0.1:8000';
        const fullUrl = `${apiUrl}${mainPhoto.startsWith('/') ? '' : '/'}${mainPhoto}`;
        if (isValidUrl(fullUrl)) {
          return fullUrl;
        }
      }
    }
    return '/img/mock-property/1.jpg';
  };

  const handleShare = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const url = `${window.location.origin}/properties/${property.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: property.title,
          text: `${property.title} on XlideLand`,
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success('Link copied', { description: 'Share this property link anywhere.' });
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return;
      toast.error("Couldn't copy link", { description: url });
    }
  };

  const cardVariants = {
    default: 'w-full',
    featured: 'w-full lg:col-span-2',
    compact: 'w-full max-w-sm',
  };

  const imageVariants = {
    default: viewMode === 'list' ? 'h-56 md:h-auto md:w-72 lg:w-80 shrink-0' : 'h-48 sm:h-56',
    featured: 'h-48 lg:h-56',
    compact: 'h-40',
  };

  return (
    <Card
      className={`group overflow-hidden bg-white border border-gray-200 hover:border-green-300 transition-all duration-300 ease-out hover:shadow-xl will-change-transform h-full flex ${
        viewMode === 'list' ? 'flex-col md:flex-row' : 'flex-col'
      } ${cardVariants[variant]}`}
    >
      {/* Image Container */}
      <div className={`relative overflow-hidden bg-gray-100 ${imageVariants[variant]}`}>
        <InstantLoadingLink href={`/properties/${property.id}`} className="block h-full w-full">
          <SafeImage
            src={getImageUrl()}
            alt={property.title}
            fill
            className={`object-cover transition-transform duration-500 ease-out group-hover:scale-105 will-change-transform ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageLoaded(true)}
            fallbackSrc="/img/mock-property/1.jpg"
          />
        </InstantLoadingLink>

        {!imageLoaded && (
          <div className="absolute inset-0 bg-gradient-to-br from-green-50 to-green-100 animate-pulse flex items-center justify-center">
            <div className="w-12 h-12 bg-green-200 rounded-lg" />
          </div>
        )}

        {/* Status Badges */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-2">
          <Badge className="bg-green-800 text-white font-medium shadow-lg">
            For {property.listing_type === 'rent' ? 'rent' : 'sale'}
          </Badge>
          {property.isFeatured && (
            <Badge className="border border-amber-300 bg-amber-100 font-medium text-amber-950 shadow-sm">
              Featured
            </Badge>
          )}
        </div>

        {/* Quick Save & Share Actions */}
        <div className="absolute top-3 right-3 flex gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              saved.toggle();
            }}
            disabled={saved.isBusy}
            aria-label={saved.isSaved ? `Remove ${property.title} from saved` : `Save ${property.title}`}
            aria-pressed={saved.isSaved}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-gray-800 shadow-md backdrop-blur-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800"
          >
            <Heart
              className={`h-4 w-4 ${saved.isSaved ? 'fill-red-600 text-red-600' : 'text-gray-700'}`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label={`Share ${property.title}`}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-gray-800 shadow-md backdrop-blur-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800"
          >
            <Share2 className="h-4 w-4 text-gray-700" aria-hidden="true" />
          </button>
        </div>

        {/* Price */}
        <div className="pointer-events-none absolute bottom-3 left-3 bg-white/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-lg">
          <div className="text-lg lg:text-xl font-bold text-gray-900">
            {formatNaira(property.price)}
          </div>
          {property.listing_type === 'rent' && (
            <div className="text-xs text-gray-500">/month</div>
          )}
        </div>
      </div>

      {/* Content */}
      <CardContent className="p-4 lg:p-5 flex-1 flex flex-col">
        <div className="space-y-1 mb-3">
          <InstantLoadingLink href={`/properties/${property.id}`}>
            <h3 className="font-semibold text-lg lg:text-xl text-gray-900 group-hover:text-green-700 transition-colors duration-300 line-clamp-2">
              {property.title}
            </h3>
          </InstantLoadingLink>
          <div className="flex items-center text-gray-500 text-sm">
            <MapPin className="h-4 w-4 mr-1 shrink-0 text-green-800" aria-hidden="true" />
            <span className="line-clamp-1">
              {property.location.address}, {property.location.city}, {property.location.state}{' '}
              {property.location.zipCode}
            </span>
          </div>
        </div>

        {/* Property Details */}
        <div className="grid grid-cols-3 gap-4 mb-3 text-sm">
          <div className="flex items-center space-x-2">
            <Bed className="h-4 w-4 text-green-800" aria-hidden="true" />
            <span className="text-gray-600">
              {property.bedrooms} Bed{property.bedrooms !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <Bath className="h-4 w-4 text-green-800" aria-hidden="true" />
            <span className="text-gray-600">
              {property.bathrooms} Bath{property.bathrooms !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <Square className="h-4 w-4 text-green-800" aria-hidden="true" />
            <span className="text-gray-600">{formatArea(property.area)} sqft</span>
          </div>
        </div>

        {property.features?.length > 0 && (
          <div className="mb-3 flex items-center gap-2 text-sm text-gray-700">
            <Car className="h-4 w-4 shrink-0 text-green-800" aria-hidden="true" />
            <span className="line-clamp-1">
              {property.features.slice(0, 2).map((feature) => feature.name).join(' · ')}
            </span>
          </div>
        )}

        <div className="mb-3 flex-1">
          <Tooltip content={property.description} position="top" delay={300} className="w-full">
            <p
              className={`text-gray-600 text-sm leading-5 cursor-help ${
                viewMode === 'list' ? 'line-clamp-2' : 'line-clamp-1 h-5 overflow-hidden'
              }`}
            >
              {property.description}
            </p>
          </Tooltip>
        </div>

        {/* Agent Info & Actions */}
        <div className="mt-auto">
          <div className="flex items-center justify-between pt-3 border-t border-gray-100">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-green-600 to-green-700 rounded-full flex items-center justify-center text-white text-sm font-medium">
                {property.realtor?.name?.[0] || 'X'}
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {property.realtor?.name || 'XlideLand Team'}
                </p>
                <p className="text-xs text-gray-500">
                  {property.realtor?.title || 'Listing advisor'}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              {property.realtor?.phone && (
                <a
                  href={`tel:${property.realtor.phone.replace(/[^\d+]/g, '')}`}
                  aria-label={`Call ${property.realtor.name || 'the listing agent'}`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-300 text-green-900 hover:bg-green-50"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              {property.realtor?.email && (
                <a
                  href={`mailto:${property.realtor.email}`}
                  aria-label={`Email ${property.realtor.name || 'the listing agent'}`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-300 text-green-900 hover:bg-green-50"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
            <div className="flex items-center space-x-1">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              <span>Listed {new Date(property.createdAt).toLocaleDateString('en-NG')}</span>
            </div>
            <div className="text-right">
              <span>ID: #{property.id}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PropertyCard;
