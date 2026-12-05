'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import SearchForm from '@/components/SearchForm';
import { propertiesHref } from '@/lib/listingFilters';
import { createGeneralInquiryMessage, createWhatsAppLink } from '@/lib/whatsapp';

const heroSlides = [
  {
    image: '/img/hero-5.jpg',
    alt: 'Contemporary residence with landscaped exterior',
    eyebrow: 'Lagos · Abuja',
    title: 'Find a place that feels like yours.',
    subtitle:
      'Explore curated homes, apartments, and investment properties across Lagos and Abuja—guided directly by our local team.',
  },
  {
    image: '/img/7.jpg',
    alt: 'Modern architectural living space',
    eyebrow: 'Curated Residences',
    title: 'Thoughtfully selected spaces for modern living.',
    subtitle:
      'Browse verified listings in Naira, compare key property details, and schedule a viewing with one direct conversation.',
  },
  {
    image: '/img/hero.jpg',
    alt: 'Residential development exterior at dusk',
    eyebrow: 'Direct Advisory',
    title: 'Clear property guidance from search to handover.',
    subtitle:
      'Whether you are buying a family home, renting in the city, or exploring commercial spaces, talk straight with XlideLand.',
  },
];

const quickFilters = [
  { label: 'Lagos', href: propertiesHref({ location: 'Lagos' }) },
  { label: 'Abuja', href: propertiesHref({ location: 'Abuja' }) },
  { label: 'Houses', href: propertiesHref({ propertyType: 'house' }) },
  { label: 'Apartments', href: propertiesHref({ propertyType: 'apartment' }) },
  { label: 'Villas', href: propertiesHref({ propertyType: 'villa' }) },
  { label: 'Commercial', href: propertiesHref({ propertyType: 'commercial' }) },
];

export default function HeroSection() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const slide = heroSlides[currentSlide];
  const whatsappHref = createWhatsAppLink(createGeneralInquiryMessage());

  return (
    <section
      className="relative isolate overflow-hidden bg-slate-950 text-white"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Property search and featured showcase"
    >
      {heroSlides.map((item, index) => (
        <Image
          key={item.image}
          src={item.image}
          alt={index === currentSlide ? item.alt : ''}
          fill
          priority={index === 0}
          sizes="100vw"
          className={`object-cover object-center transition-opacity duration-1000 ${
            index === currentSlide ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}

      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/40" />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/35" />

      <div className="relative z-10 mx-auto flex min-h-[min(780px,100svh)] max-w-7xl flex-col justify-center px-4 pb-12 pt-28 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-green-200 backdrop-blur-sm">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{slide.eyebrow}</span>
            </div>

            <h1 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              {slide.title}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              {slide.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-3 self-start lg:self-end">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
            >
              <MessageCircle className="h-4 w-4 text-green-300" aria-hidden="true" />
              Chat on WhatsApp
            </a>
            <div className="flex items-center gap-1.5" role="group" aria-label="Hero slide controls">
              <button
                type="button"
                onClick={() => setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)}
                aria-label="Previous showcase slide"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-slate-950/50 text-white transition-colors hover:bg-white/20"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentSlide((prev) => (prev + 1) % heroSlides.length)}
                aria-label="Next showcase slide"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-slate-950/50 text-white transition-colors hover:bg-white/20"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 w-full max-w-5xl rounded-2xl bg-white p-3 text-gray-900 shadow-2xl sm:p-5">
          <SearchForm variant="hero" />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium uppercase tracking-wider text-white/75">
            Quick browse:
          </span>
          {quickFilters.map((chip) => (
            <Link
              key={chip.label}
              href={chip.href}
              className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:border-green-300/60 hover:bg-green-800/70"
            >
              {chip.label}
            </Link>
          ))}
        </div>

        <div className="mt-8 grid max-w-4xl grid-cols-1 gap-3 border-t border-white/15 pt-6 text-sm text-white/90 sm:grid-cols-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-green-300" aria-hidden="true" />
            <span>Direct listings in Naira (₦)</span>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-green-300" aria-hidden="true" />
            <span>Lagos &amp; Abuja local coverage</span>
          </div>
          <div className="flex items-center gap-2.5">
            <MessageCircle className="h-4 w-4 shrink-0 text-green-300" aria-hidden="true" />
            <span>Same-day WhatsApp &amp; viewing requests</span>
          </div>
        </div>
      </div>
    </section>
  );
}
