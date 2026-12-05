import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  FileCheck2,
  ListFilter,
  MessageCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';

const steps = [
  {
    icon: Search,
    title: 'Start with your search',
    description:
      'Narrow by city, neighbourhood, budget in Naira, bedrooms, and property type to surface homes that match.',
  },
  {
    icon: ListFilter,
    title: 'Review verified listing details',
    description:
      'Compare asking price, floor area, amenities, photo galleries, and the assigned listing contact on every page.',
  },
  {
    icon: MessageCircle,
    title: 'Connect directly with XlideLand',
    description:
      'Submit an inquiry or open WhatsApp pre-filled with the property details to schedule an in-person or guided viewing.',
  },
];

const pillars = [
  {
    icon: Compass,
    title: 'Lagos & Abuja focus',
    description: 'Deep local familiarity with residential and commercial corridors across both cities.',
  },
  {
    icon: ShieldCheck,
    title: 'Clear Naira pricing',
    description: 'Transparent asking prices and property specs straight from active listing records.',
  },
  {
    icon: FileCheck2,
    title: 'Structured viewings',
    description: 'Coordinated property inspections and direct Q&A without unnecessary middlemen.',
  },
  {
    icon: MessageCircle,
    title: 'Responsive team',
    description: 'Reach us directly on WhatsApp or through your dashboard inquiry tracker.',
  },
];

export default function HowItWorksSection() {
  return (
    <section className="bg-stone-50 py-16 sm:py-24" aria-labelledby="how-it-works-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-green-800">
              How XlideLand works
            </p>
            <h2 id="how-it-works-heading" className="mt-3 text-3xl font-semibold tracking-tight text-gray-950 sm:text-4xl">
              From property search to a real conversation.
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-gray-700">
              A straightforward process designed around clarity, direct communication, and local guidance.
            </p>
          </div>
          <Link
            href="/properties"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 font-semibold text-green-900 underline underline-offset-4 hover:text-green-800"
          >
            Browse all properties
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, description }, index) => (
            <li
              key={title}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-800">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-gray-500">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-6 text-xl font-semibold text-gray-950">{title}</h3>
                <p className="mt-2.5 leading-relaxed text-gray-700">{description}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-10 grid gap-4 rounded-2xl border border-gray-200 bg-white p-6 sm:grid-cols-2 lg:grid-cols-4 sm:p-8">
          {pillars.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex items-start gap-3.5">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-800">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-semibold text-gray-950">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-gray-700">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
