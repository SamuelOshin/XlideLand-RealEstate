import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Building2, Home, Landmark, MapPin } from 'lucide-react';
import { propertiesHref, PROPERTY_TYPES } from '@/lib/listingFilters';

const featuredLocations = [
  {
    name: 'Lagos',
    subtitle: 'VI · Ikoyi · Lekki',
    description: 'Waterfront apartments, family residences, and prime commercial corridors across Lagos.',
    image: '/img/mock-property/1.jpg',
    href: propertiesHref({ location: 'Lagos' }),
  },
  {
    name: 'Abuja',
    subtitle: 'Maitama · Wuse II · Gwarinpa',
    description: 'Spacious detached homes, diplomatic-quarter villas, and modern estates in the FCT.',
    image: '/img/mock-property/02.jpg',
    href: propertiesHref({ location: 'Abuja' }),
  },
  {
    name: 'Lekki & Victoria Island',
    subtitle: 'Coastal & urban hubs',
    description: 'Contemporary developments and serviced apartments close to business and leisure districts.',
    image: '/img/mock-property/03.jpg',
    href: propertiesHref({ location: 'Lekki' }),
  },
  {
    name: 'Ikoyi & Maitama',
    subtitle: 'Signature neighbourhoods',
    description: 'Private residences and signature properties in two of Nigeria’s most sought-after districts.',
    image: '/img/mock-property/04.jpg',
    href: propertiesHref({ location: 'Ikoyi' }),
  },
];

const typeIcons: Record<string, typeof Home> = {
  house: Home,
  apartment: Building2,
  condo: Building2,
  townhouse: Home,
  villa: Landmark,
  penthouse: Building2,
  loft: Building2,
  commercial: Landmark,
};

export default function BrowseAreasSection() {
  return (
    <section className="bg-white py-16 sm:py-24" aria-labelledby="browse-areas-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-green-800">
              Browse by location
            </p>
            <h2 id="browse-areas-heading" className="mt-3 text-3xl font-semibold tracking-tight text-gray-950 sm:text-4xl">
              Explore properties across Lagos and Abuja.
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-gray-700">
              Jump straight into listings by city, neighbourhood, or property style.
            </p>
          </div>
          <Link
            href="/properties"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-green-800 underline underline-offset-4 hover:text-green-900"
          >
            View all listings
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredLocations.map((area) => (
            <Link
              key={area.name}
              href={area.href}
              className="group relative flex min-h-[300px] flex-col justify-end overflow-hidden rounded-2xl bg-slate-900 shadow-sm transition-transform duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 focus-visible:ring-offset-2"
            >
              <Image
                src={area.image}
                alt={`${area.name} properties`}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent" />
              <div className="relative z-10 p-5 text-white">
                <div className="mb-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-green-200 backdrop-blur-sm">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{area.subtitle}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-semibold text-white">{area.name}</h3>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors group-hover:bg-green-700">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm text-white/85">{area.description}</p>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-gray-200 bg-stone-50 p-6 sm:p-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-950">Browse by property type</h3>
              <p className="text-sm text-gray-700">Filter the catalogue directly by the kind of space you want.</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {PROPERTY_TYPES.map((type) => {
              const Icon = typeIcons[type.value] ?? Home;
              return (
                <Link
                  key={type.value}
                  href={propertiesHref({ propertyType: type.value })}
                  className="group flex flex-col items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-4 text-center transition-colors hover:border-green-800 hover:bg-green-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-800 transition-colors group-hover:bg-green-800 group-hover:text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium text-gray-900">{type.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
