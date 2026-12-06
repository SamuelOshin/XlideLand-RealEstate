import Image from 'next/image';
import { MessageCircle } from 'lucide-react';
import SearchForm from '@/components/SearchForm';
import { createGeneralInquiryMessage, createWhatsAppLink } from '@/lib/whatsapp';

export default function HeroSection() {
  const whatsappHref = createWhatsAppLink(createGeneralInquiryMessage());

  return (
    <section className="relative isolate overflow-hidden bg-stone-900 text-white" aria-labelledby="hero-heading">
      <Image
        src="/img/hero.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/50 to-black/15" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex min-h-[min(680px,100svh)] max-w-7xl flex-col justify-center px-4 pb-14 pt-28 sm:px-6 lg:px-8">
        <h1
          id="hero-heading"
          className="max-w-2xl text-4xl font-semibold leading-[1.1] tracking-tight text-balance sm:text-5xl lg:text-6xl"
        >
          Find a home in Lagos or Abuja.
        </h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-white/90">
          Browse current listings in both cities, then contact the team directly about any property.
        </p>

        <div className="mt-8 sm:mt-10">
          <SearchForm variant="hero" />
        </div>

        <p className="mt-5 text-base text-white/90">
          Prefer to talk?{' '}
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-white underline underline-offset-4 hover:text-green-200"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Message us on WhatsApp
          </a>
        </p>
      </div>
    </section>
  );
}
