import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, MapPin, MessageCircle, Phone } from 'lucide-react';
import { COMPANY } from '@/lib/company';
import { propertiesHref } from '@/lib/listingFilters';
import {
  WHATSAPP_NUMBER,
  createGeneralInquiryMessage,
  createWhatsAppLink,
} from '@/lib/whatsapp';

const propertyLinks = [
  { href: '/properties', label: 'All Properties' },
  { href: propertiesHref({ propertyType: 'house' }), label: 'Houses' },
  { href: propertiesHref({ propertyType: 'apartment' }), label: 'Apartments' },
  { href: propertiesHref({ propertyType: 'villa' }), label: 'Villas' },
  { href: propertiesHref({ propertyType: 'commercial' }), label: 'Commercial' },
];

const locationLinks = [
  { href: propertiesHref({ location: 'Lagos' }), label: 'Lagos Properties' },
  { href: propertiesHref({ location: 'Abuja' }), label: 'Abuja Properties' },
  { href: propertiesHref({ location: 'Lekki' }), label: 'Lekki' },
  { href: propertiesHref({ location: 'Ikoyi' }), label: 'Ikoyi' },
  { href: propertiesHref({ location: 'Maitama' }), label: 'Maitama' },
];

const companyLinks = [
  { href: '/about', label: 'About XlideLand' },
  { href: '/contact', label: 'Contact Us' },
  { href: '/auth/login', label: 'Sign In' },
  { href: '/auth/register', label: 'Create Account' },
  { href: '/dashboard', label: 'Client Dashboard' },
];

export default function Footer() {
  const whatsappHref = createWhatsAppLink(createGeneralInquiryMessage());

  return (
    <footer className="border-t border-white/10 bg-[#09110d] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-3 rounded-xl bg-stone-50 px-3.5 py-2 shadow-sm">
              <Image
                src="/img/xlidelogo.png"
                alt={`${COMPANY.name} Logo`}
                width={120}
                height={40}
                className="h-9 w-auto"
              />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-stone-300">
              {COMPANY.name} is a boutique Nigerian real-estate agency founded by {COMPANY.founder},
              offering curated property discovery and direct guidance across{' '}
              {COMPANY.offices.join(' and ')}.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-green-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-green-600"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Chat on WhatsApp
              </a>
              <a
                href={`tel:${WHATSAPP_NUMBER.replace(/[^\d+]/g, '')}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-stone-100 transition-colors hover:bg-white/10"
              >
                <Phone className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                {WHATSAPP_NUMBER}
              </a>
            </div>
          </div>

          {/* Explore Properties */}
          <div className="lg:col-span-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-emerald-300">
              Properties
            </h2>
            <ul className="mt-4 space-y-2.5">
              {propertyLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1 text-sm text-stone-300 transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Locations */}
          <div className="lg:col-span-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-emerald-300">
              Locations
            </h2>
            <ul className="mt-4 space-y-2.5">
              {locationLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1.5 text-sm text-stone-300 transition-colors hover:text-white"
                  >
                    <MapPin className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company & Account */}
          <div className="lg:col-span-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-emerald-300">
              Company
            </h2>
            <ul className="mt-4 space-y-2.5">
              {companyLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1 text-sm text-stone-300 transition-colors hover:text-white"
                  >
                    {item.label}
                    <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-stone-400 sm:flex-row sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} {COMPANY.name}. All rights reserved.
          </p>
          <p>Serving {COMPANY.offices.join(' & ')} · All prices in Nigerian Naira (₦)</p>
        </div>
      </div>
    </footer>
  );
}
