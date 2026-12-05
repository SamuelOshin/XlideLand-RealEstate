import Link from 'next/link';
import { MessageCircle, Plus } from 'lucide-react';
import { COMPANY } from '@/lib/company';
import { createGeneralInquiryMessage, createWhatsAppLink } from '@/lib/whatsapp';

const questions = [
  {
    question: 'Which cities and neighbourhoods does XlideLand cover?',
    answer: `XlideLand serves property seekers across ${COMPANY.offices.join(' and ')}, including prime residential and commercial districts such as Victoria Island, Ikoyi, Lekki, Maitama, and Wuse II.`,
  },
  {
    question: 'How do I ask about a property or book a viewing?',
    answer:
      'Open any listing page to submit the Request Information form directly to our team, or tap the WhatsApp button to start a conversation pre-filled with that property’s reference.',
  },
  {
    question: 'Can I browse both properties for sale and properties to rent?',
    answer:
      'Yes. Each listing clearly indicates whether it is available for sale or rent, with pricing displayed in Nigerian Naira (₦).',
  },
  {
    question: 'What if I do not see a property that matches my brief?',
    answer:
      'Send us your preferred location, property type, and budget through the consultation form below or on WhatsApp. Our team can advise on upcoming or tailored options.',
  },
  {
    question: 'Do I need an account to browse listings?',
    answer:
      'No—anyone can search, filter, and inquire about properties without signing in. Creating an account lets you save favourite listings and track your inquiries in your dashboard.',
  },
];

export default function FAQSection() {
  const whatsappHref = createWhatsAppLink(createGeneralInquiryMessage());

  return (
    <section className="bg-stone-50 py-16 sm:py-24" aria-labelledby="faq-heading">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:px-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-green-800">
            Good to know
          </p>
          <h2 id="faq-heading" className="mt-3 text-3xl font-semibold tracking-tight text-gray-950 sm:text-4xl">
            Common questions, answered clearly.
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-gray-700">
            Everything you need to know about browsing, saving, and arranging property viewings with XlideLand.
          </p>
          <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6">
            <h3 className="font-semibold text-gray-950">Have a specific question?</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-700">
              Message our team directly on WhatsApp or visit the contact page.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-green-800 px-4 text-sm font-semibold text-white hover:bg-green-900"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Chat on WhatsApp
              </a>
              <Link
                href="/contact"
                className="inline-flex min-h-10 items-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-stone-50"
              >
                Contact page
              </Link>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white px-6 py-2 sm:px-8">
          <div className="divide-y divide-gray-200">
            {questions.map(({ question, answer }) => (
              <details key={question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-lg font-semibold text-gray-950 marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 focus-visible:ring-offset-4">
                  <span>{question}</span>
                  <Plus
                    className="h-5 w-5 shrink-0 text-green-800 transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  />
                </summary>
                <p className="pt-3 leading-relaxed text-gray-700">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
