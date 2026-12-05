import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { COMPANY } from '@/lib/company';
import { propertiesHref } from '@/lib/listingFilters';
import {
  WHATSAPP_NUMBER,
  createGeneralInquiryMessage,
  createWhatsAppLink,
} from '@/lib/whatsapp';

const values = [
  {
    icon: ShieldCheck,
    title: 'Trust & Transparency',
    description:
      'Every listing carries factual details and Naira pricing straight from our active records—no inflated claims or hidden surprises.',
  },
  {
    icon: Compass,
    title: 'Local Market Depth',
    description:
      'Focused coverage across Lagos and Abuja lets us advise on neighbourhoods, accessibility, and property fit with clarity.',
  },
  {
    icon: HeartHandshake,
    title: 'Personal Guidance',
    description:
      'You speak directly with a real team—from your first question on WhatsApp through property viewings and next steps.',
  },
  {
    icon: Sparkles,
    title: 'Curated Standards',
    description:
      'Whether you are buying a home, leasing an apartment, or evaluating commercial space, we highlight well-presented options.',
  },
];

const founderSpecialties = [
  'Residential Homes & Estates',
  'Lagos & Abuja Advisory',
  'First-Time Buyer Guidance',
  'Commercial & Investment Spaces',
];

const servicePillars = [
  'Curated property discovery across Lagos and Abuja',
  'Direct scheduling for in-person and guided viewings',
  'Clear Naira (₦) pricing and specification comparisons',
  'Dedicated follow-up via WhatsApp, phone, and dashboard inquiries',
];

export default function AboutPage() {
  const whatsappHref = createWhatsAppLink(createGeneralInquiryMessage());

  return (
    <main className="min-h-screen bg-white">
      {/* Hero Banner */}
      <section className="relative isolate overflow-hidden bg-green-950 pb-20 pt-32 text-white sm:pb-24 sm:pt-36">
        <Image
          src="/img/about-hero.jpg"
          alt="Contemporary residential architecture in Nigeria"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-green-950/90 via-emerald-950/85 to-slate-950/90" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-green-200">
              About {COMPANY.name}
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Local property guidance, built around real conversations.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-green-50/90 sm:text-xl">
              {COMPANY.name} is a boutique Nigerian real-estate agency founded by {COMPANY.founder},
              helping buyers, renters, and investors navigate property opportunities across{' '}
              {COMPANY.offices.join(' and ')}.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/properties"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 font-semibold text-green-950 transition-colors hover:bg-green-50"
              >
                Explore properties
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/60 bg-white/10 px-6 font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                Chat on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Agency Story & Showcase */}
      <section className="py-16 sm:py-24" aria-labelledby="story-heading">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-green-800">
              Why we exist
            </p>
            <h2 id="story-heading" className="mt-3 text-3xl font-semibold tracking-tight text-gray-950 sm:text-4xl">
              Making Nigerian property search straightforward and personal.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-gray-700">
              Finding the right property in Lagos or Abuja often means sifting through fragmented
              listings and slow responses. {COMPANY.name} brings curated listings, clear pricing in
              Naira, and direct access to a responsive local team together in one place.
            </p>

            <ul className="mt-6 space-y-3">
              {servicePillars.map((pillar) => (
                <li key={pillar} className="flex items-start gap-3 text-gray-800">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-700" aria-hidden="true" />
                  <span>{pillar}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-stone-100 shadow-lg">
            <Image
              src="/img/showcase.jpg"
              alt="Interior and architectural property showcase"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="bg-stone-50 py-16 sm:py-24" aria-labelledby="values-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-green-800">
              How we work
            </p>
            <h2 id="values-heading" className="mt-3 text-3xl font-semibold tracking-tight text-gray-950 sm:text-4xl">
              Standards we hold across every inquiry.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {values.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-800">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-gray-950">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-700">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Founder & Offices */}
      <section className="py-16 sm:py-24" aria-labelledby="leadership-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Founder Card */}
            <div className="flex flex-col gap-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:p-8">
              <div className="relative h-56 w-full shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-auto sm:w-48">
                <Image
                  src="/img/founder.jpg"
                  alt={`${COMPANY.founder}, Founder of ${COMPANY.name}`}
                  fill
                  sizes="(max-width: 640px) 100vw, 192px"
                  className="object-cover object-top"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-800">
                    Leadership
                  </p>
                  <h2 id="leadership-heading" className="mt-2 text-2xl font-semibold text-gray-950">
                    {COMPANY.founder}
                  </h2>
                  <p className="text-sm font-medium text-green-800">
                    Founder, {COMPANY.name}
                  </p>
                  <p className="mt-3 leading-relaxed text-gray-700">
                    {COMPANY.founder} founded {COMPANY.name} to give property seekers in Nigeria a
                    calm, reliable alternative—combining curated property discovery with direct,
                    responsive guidance.
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {founderSpecialties.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-medium text-green-950"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3 border-t border-gray-100 pt-4">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-green-800 px-4 text-sm font-semibold text-white hover:bg-green-900"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Message on WhatsApp
                  </a>
                  <a
                    href={`tel:${WHATSAPP_NUMBER.replace(/[^\d+]/g, '')}`}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-stone-50"
                  >
                    <Phone className="h-4 w-4 text-green-800" aria-hidden="true" />
                    {WHATSAPP_NUMBER}
                  </a>
                </div>
              </div>
            </div>

            {/* Service Areas Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-stone-50 p-6 sm:p-8">
              <div>
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-green-800 shadow-sm">
                    <Building2 className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-xl font-semibold text-gray-950">Where we serve</h3>
                    <p className="text-sm text-gray-700">Active property coverage</p>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  {COMPANY.offices.map((office) => (
                    <Link
                      key={office}
                      href={propertiesHref({ location: office })}
                      className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3.5 transition-colors hover:border-green-800 hover:bg-green-50"
                    >
                      <span className="flex items-center gap-3 font-semibold text-gray-950">
                        <MapPin className="h-4 w-4 text-green-800" aria-hidden="true" />
                        {office}
                      </span>
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-green-800">
                        Browse listings
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4">
                <p className="text-sm font-semibold text-gray-950">Looking for a specific brief?</p>
                <p className="mt-1 text-sm text-gray-700">
                  Share your location and budget on our contact page and we will follow up directly.
                </p>
                <Link
                  href="/contact"
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-green-800 underline underline-offset-4 hover:text-green-900"
                >
                  Go to contact page
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-gray-200 bg-stone-50 px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 rounded-3xl bg-green-950 p-8 text-center text-white shadow-xl sm:p-10 lg:flex-row lg:p-12 lg:text-left">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-200">
              Explore active listings
            </p>
            <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">
              Ready to view properties in Lagos or Abuja?
            </h2>
            <p className="mt-2 text-green-100">
              Start browsing active listings or open a direct WhatsApp chat with our team.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row shrink-0">
            <Link
              href="/properties"
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-6 font-semibold text-green-950 hover:bg-green-50"
            >
              Browse properties
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/60 px-6 font-semibold text-white hover:bg-white/10"
            >
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
