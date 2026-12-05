import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, MapPin, MessageCircle } from 'lucide-react';
import { COMPANY } from '@/lib/company';
import { createGeneralInquiryMessage, createWhatsAppLink } from '@/lib/whatsapp';

const commitments = [
  'Curated residential and commercial listings across Lagos & Abuja',
  'Direct founder-led oversight and personal viewing coordination',
  'Clear Naira pricing and honest property walkthroughs',
  'Fast WhatsApp and web inquiry support from search to close',
];

export default function AboutSection() {
  const whatsappHref = createWhatsAppLink(createGeneralInquiryMessage());

  return (
    <section className="bg-white py-16 sm:py-24" aria-labelledby="agency-heading">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        {/* Visual Story Collage */}
        <div className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-stone-100 shadow-lg">
            <Image
              src="/img/showcase.jpg"
              alt="Curated Nigerian real estate showcase"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          {/* Founder Spotlight Card */}
          <div className="mt-4 flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-lg sm:absolute sm:-bottom-6 sm:left-6 sm:right-6 sm:mt-0">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-green-700">
              <Image
                src="/img/founder.jpg"
                alt={`${COMPANY.founder}, Founder of ${COMPANY.name}`}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-gray-950">
                Founded by {COMPANY.founder}
              </p>
              <p className="text-sm text-gray-700">
                Boutique agency serving Lagos &amp; Abuja
              </p>
            </div>
            <div className="hidden items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-900 sm:inline-flex">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{COMPANY.offices.join(' · ')}</span>
            </div>
          </div>
        </div>

        {/* Editorial Copy */}
        <div className="sm:pt-4 lg:pt-0">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-green-800">
            About {COMPANY.name}
          </p>
          <h2 id="agency-heading" className="mt-3 text-3xl font-semibold tracking-tight text-gray-950 sm:text-4xl">
            Property advice rooted in Nigeria, built around real people.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-gray-700">
            {COMPANY.name} is a boutique real-estate agency founded by {COMPANY.founder}.
            We help buyers, renters, and investors explore verified opportunities across{' '}
            {COMPANY.offices.join(' and ')} without the guesswork.
          </p>

          <ul className="mt-6 space-y-3">
            {commitments.map((item) => (
              <li key={item} className="flex items-start gap-3 text-gray-800">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-700" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/about"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-green-800 px-6 font-semibold text-white transition-colors hover:bg-green-900"
            >
              Get to know the agency
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-6 font-semibold text-gray-900 transition-colors hover:bg-stone-50"
            >
              <MessageCircle className="h-4 w-4 text-green-800" aria-hidden="true" />
              Speak with {COMPANY.founder}&apos;s team
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
