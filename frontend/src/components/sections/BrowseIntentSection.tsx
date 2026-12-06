import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { propertiesHref } from '@/lib/listingFilters';
import type { ListingType } from '@/lib/listingFilters';

const intents: {
  type: ListingType;
  title: string;
  description: string;
  image: string;
}[] = [
  {
    type: 'sale',
    title: 'Properties for sale',
    description: 'Browse listings available to buy in Lagos and Abuja.',
    image: '/img/mock-property/04.jpg',
  },
  {
    type: 'rent',
    title: 'Properties for rent',
    description: 'Explore rental listings across Lagos and Abuja.',
    image: '/img/mock-property/05.jpg',
  },
];

export default function BrowseIntentSection() {
  return (
    <section className="bg-stone-100 py-16 sm:py-20" aria-labelledby="browse-intent-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2
              id="browse-intent-heading"
              className="text-3xl font-semibold tracking-tight text-gray-950 sm:text-4xl"
            >
              Looking to buy or rent?
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-gray-700">
              Choose a starting point, then narrow by location and property type.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {intents.map((intent) => (
            <Link
              key={intent.type}
              href={propertiesHref({ listingType: intent.type })}
              className="group relative isolate flex min-h-[320px] flex-col justify-end overflow-hidden rounded-2xl bg-slate-950 text-white shadow-sm transition-shadow hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 focus-visible:ring-offset-2 sm:min-h-[380px]"
            >
              <Image
                src={intent.image}
                alt=""
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
              <div className="relative z-10 p-6 sm:p-8">
                <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  {intent.title}
                </h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-white/90 sm:text-base">
                  {intent.description}
                </p>
                <span className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-semibold text-green-950 transition-colors group-hover:bg-green-100">
                  Browse listings
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
