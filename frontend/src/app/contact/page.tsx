'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { contactsAPI } from '@/lib/api';
import { COMPANY } from '@/lib/company';
import { propertiesHref } from '@/lib/listingFilters';
import {
  WHATSAPP_NUMBER,
  createGeneralInquiryMessage,
  createWhatsAppLink,
} from '@/lib/whatsapp';

type ContactField = 'name' | 'email' | 'phone' | 'subject' | 'message';
type ContactValues = Record<ContactField, string> & {
  contact_type: string;
  property_type: string;
  budget_range: string;
};
type ContactErrors = Partial<Record<ContactField, string>>;

const initialValues: ContactValues = {
  name: '',
  email: '',
  phone: '',
  subject: '',
  message: '',
  contact_type: 'general',
  property_type: '',
  budget_range: '',
};

const CONTACT_TYPES = [
  { value: 'general', label: 'General Inquiry' },
  { value: 'consultation', label: 'Property Consultation' },
  { value: 'viewing', label: 'Schedule a Viewing' },
  { value: 'support', label: 'Account or Listing Support' },
];

const PROPERTY_TYPES = [
  { value: '', label: 'Not specified' },
  { value: 'house', label: 'House' },
  { value: 'apartment', label: 'Apartment' },
  { value: 'villa', label: 'Villa' },
  { value: 'townhouse', label: 'Townhouse' },
  { value: 'condo', label: 'Condo' },
  { value: 'land', label: 'Land' },
  { value: 'commercial', label: 'Commercial' },
];

const BUDGET_RANGES = [
  { value: '', label: 'Not specified' },
  { value: 'under_50m', label: 'Under ₦50M' },
  { value: '50m_100m', label: '₦50M – ₦100M' },
  { value: '100m_200m', label: '₦100M – ₦200M' },
  { value: '200m_500m', label: '₦200M – ₦500M' },
  { value: '500m_1b', label: '₦500M – ₦1B' },
  { value: 'over_1b', label: 'Over ₦1B' },
];

const nextSteps = [
  {
    step: '01',
    title: 'Your inquiry reaches the team',
    description: 'Messages submitted here or on WhatsApp go straight to our Lagos and Abuja advisory team.',
  },
  {
    step: '02',
    title: 'Matched options & clarifications',
    description: 'We confirm availability, answer specification questions, and share relevant alternatives if needed.',
  },
  {
    step: '03',
    title: 'Arrange a viewing',
    description: 'We coordinate a convenient inspection schedule directly with you.',
  },
];

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {};
  if (values.name.trim().length < 2) errors.name = 'Enter your name.';
  if (!emailPattern.test(values.email.trim())) errors.email = 'Enter a valid email address.';
  const phoneDigits = values.phone.replace(/\D/g, '');
  if (phoneDigits.length < 7 || phoneDigits.length > 15) errors.phone = 'Enter a valid phone number.';
  if (!values.message.trim()) errors.message = 'Tell us how we can help.';
  return errors;
}

export default function ContactPage() {
  const [values, setValues] = useState<ContactValues>(initialValues);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const [failure, setFailure] = useState('');
  const whatsappHref = createWhatsAppLink(createGeneralInquiryMessage(values.name.trim() || undefined));

  const update = (field: keyof ContactValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    if (field in errors) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
    setStatus((current) => (current === 'failed' ? 'idle' : current));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fieldErrors = validate(values);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) return;

    setStatus('sending');
    setFailure('');
    try {
      await contactsAPI.createContact({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        message: values.message.trim(),
        subject: values.subject.trim() || 'Website contact request',
        contact_type: values.contact_type || 'general',
        ...(values.property_type ? { property_type: values.property_type } : {}),
        ...(values.budget_range ? { budget_range: values.budget_range } : {}),
      });
      setStatus('sent');
      setValues(initialValues);
    } catch (error: unknown) {
      const response = (error as {
        response?: { data?: { detail?: string; message?: string; errors?: Record<string, unknown> } };
      })?.response;
      const serverErrors: ContactErrors = {};
      (['name', 'email', 'phone', 'subject', 'message'] as const).forEach((field) => {
        const value = response?.data?.errors?.[field];
        const message = Array.isArray(value) ? value[0] : value;
        if (typeof message === 'string') serverErrors[field] = message;
      });
      if (Object.keys(serverErrors).length > 0) {
        setErrors(serverErrors);
        setStatus('idle');
        return;
      }
      setFailure(
        response?.data?.detail ??
          response?.data?.message ??
          'We could not send your message. Please try again or contact us on WhatsApp.'
      );
      setStatus('failed');
    }
  };

  const fieldError = (field: ContactField) =>
    errors[field] ? (
      <p id={`${field}-error`} className="mt-1 text-sm text-red-700">
        {errors[field]}
      </p>
    ) : null;

  return (
    <main className="min-h-screen bg-stone-50">
      {/* Emerald Hero Header */}
      <section className="bg-gradient-to-br from-green-950 via-emerald-950 to-slate-950 px-4 pb-16 pt-32 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-green-200">
              Contact {COMPANY.name}
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Let&apos;s talk about your next move.
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-green-50/90">
              Tell us what you are looking for in Lagos or Abuja, request a viewing, or start an
              instant conversation with our team on WhatsApp.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 text-white backdrop-blur-sm transition-colors hover:bg-white/15"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-700 text-white">
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold">WhatsApp Direct</p>
                <p className="text-xs text-green-100">Fastest channel for viewings</p>
              </div>
            </a>

            <a
              href={`tel:${WHATSAPP_NUMBER.replace(/[^\d+]/g, '')}`}
              className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 text-white backdrop-blur-sm transition-colors hover:bg-white/15"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-green-200">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold">Call Us</p>
                <p className="text-xs text-green-100">{WHATSAPP_NUMBER}</p>
              </div>
            </a>

            <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 text-white backdrop-blur-sm">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-green-200">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold">Service Coverage</p>
                <p className="text-xs text-green-100">{COMPANY.offices.join(' & ')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Contact Grid */}
      <section className="px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.82fr_1.18fr]">
          {/* Sidebar Details */}
          <aside className="space-y-6">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-gray-950">Direct channels</h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-700">
                Prefer a quick chat? Reach out directly on WhatsApp or call our line during business
                hours.
              </p>

              <div className="mt-5 space-y-3">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-green-800 px-5 font-semibold text-white transition-colors hover:bg-green-900"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  Chat on WhatsApp
                </a>
                <a
                  href={`tel:${WHATSAPP_NUMBER.replace(/[^\d+]/g, '')}`}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-5 font-semibold text-gray-900 transition-colors hover:bg-stone-50"
                >
                  <Phone className="h-4 w-4 text-green-800" aria-hidden="true" />
                  Call {WHATSAPP_NUMBER}
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <Building2 className="h-5 w-5 text-green-800" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-gray-950">Cities we serve</h2>
              </div>
              <p className="mt-2 text-sm text-gray-700">
                Browse active listings in our core markets or request an area-specific shortlist.
              </p>
              <div className="mt-4 space-y-2.5">
                {COMPANY.offices.map((office) => (
                  <Link
                    key={office}
                    href={propertiesHref({ location: office })}
                    className="flex items-center justify-between rounded-xl border border-gray-200 bg-stone-50 px-4 py-3 text-sm font-semibold text-gray-900 transition-colors hover:border-green-800 hover:bg-green-50"
                  >
                    <span className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-green-800" aria-hidden="true" />
                      {office}
                    </span>
                    <ArrowRight className="h-4 w-4 text-green-800" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-green-800" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-gray-950">Inspection scheduling</h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-gray-700">
                Have a specific property in mind? Include the property name or ID in your message and
                let us know your preferred day for a viewing.
              </p>
            </div>
          </aside>

          {/* Inquiry Form */}
          <form
            onSubmit={submit}
            noValidate
            className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <div>
              <h2 className="text-2xl font-semibold text-gray-950">Send us a message</h2>
              <p className="mt-1 text-sm text-gray-700">
                Share your details and property preferences—we will follow up promptly.
              </p>
            </div>

            {status === 'sent' && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 p-4 text-green-950"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-700" aria-hidden="true" />
                <p>Thanks. Your message has been sent to the XlideLand team.</p>
              </div>
            )}
            {status === 'failed' && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
                <p>{failure}</p>
              </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className="mb-1.5 block text-sm font-medium text-gray-800">
                  Your name
                </label>
                <Input
                  id="contact-name"
                  autoComplete="name"
                  placeholder="Full name"
                  value={values.name}
                  onChange={(event) => update('name', event.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                  className="min-h-11 bg-white text-gray-950"
                />
                {fieldError('name')}
              </div>
              <div>
                <label htmlFor="contact-type" className="mb-1.5 block text-sm font-medium text-gray-800">
                  Inquiry type
                </label>
                <select
                  id="contact-type"
                  value={values.contact_type}
                  onChange={(event) => update('contact_type', event.target.value)}
                  className="min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800"
                >
                  {CONTACT_TYPES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-email" className="mb-1.5 block text-sm font-medium text-gray-800">
                  Email
                </label>
                <Input
                  id="contact-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={values.email}
                  onChange={(event) => update('email', event.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  className="min-h-11 bg-white text-gray-950"
                />
                {fieldError('email')}
              </div>
              <div>
                <label htmlFor="contact-phone" className="mb-1.5 block text-sm font-medium text-gray-800">
                  Phone / WhatsApp
                </label>
                <Input
                  id="contact-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+234 ..."
                  value={values.phone}
                  onChange={(event) => update('phone', event.target.value)}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'phone-error' : undefined}
                  className="min-h-11 bg-white text-gray-950"
                />
                {fieldError('phone')}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <label htmlFor="contact-subject" className="mb-1.5 block text-sm font-medium text-gray-800">
                  Subject (optional)
                </label>
                <Input
                  id="contact-subject"
                  placeholder="e.g. 4-bed home in Lekki"
                  value={values.subject}
                  onChange={(event) => update('subject', event.target.value)}
                  className="min-h-11 bg-white text-gray-950"
                />
              </div>
              <div>
                <label htmlFor="contact-property-type" className="mb-1.5 block text-sm font-medium text-gray-800">
                  Property type
                </label>
                <select
                  id="contact-property-type"
                  value={values.property_type}
                  onChange={(event) => update('property_type', event.target.value)}
                  className="min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800"
                >
                  {PROPERTY_TYPES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="contact-budget" className="mb-1.5 block text-sm font-medium text-gray-800">
                  Budget range
                </label>
                <select
                  id="contact-budget"
                  value={values.budget_range}
                  onChange={(event) => update('budget_range', event.target.value)}
                  className="min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800"
                >
                  {BUDGET_RANGES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium text-gray-800">
                How can we help?
              </label>
              <textarea
                id="contact-message"
                rows={5}
                placeholder="Share your preferred city, neighbourhood, timeline, or questions about a listing…"
                value={values.message}
                onChange={(event) => update('message', event.target.value)}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? 'message-error' : undefined}
                className={`w-full rounded-md border bg-white px-3 py-2 text-gray-950 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800 ${
                  errors.message ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {fieldError('message')}
            </div>

            <Button
              type="submit"
              disabled={status === 'sending'}
              className="min-h-12 w-full bg-green-800 font-semibold text-white hover:bg-green-900"
            >
              {status === 'sending' ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="mr-2 h-5 w-5" aria-hidden="true" />
              )}
              {status === 'sending' ? 'Sending…' : 'Send message'}
            </Button>
          </form>
        </div>
      </section>

      {/* What Happens Next */}
      <section className="border-t border-gray-200 bg-white px-4 py-14 sm:px-6 lg:px-8" aria-labelledby="next-steps-heading">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-green-800">
              What happens next
            </p>
            <h2 id="next-steps-heading" className="mt-2 text-2xl font-semibold text-gray-950 sm:text-3xl">
              From your message to a scheduled viewing.
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {nextSteps.map((item) => (
              <div key={item.step} className="rounded-2xl border border-gray-200 bg-stone-50 p-6">
                <span className="text-sm font-semibold tabular-nums text-green-800">{item.step}</span>
                <h3 className="mt-3 text-lg font-semibold text-gray-950">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-700">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
