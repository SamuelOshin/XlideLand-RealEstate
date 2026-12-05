'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { contactsAPI } from '@/lib/api';
import { ContactFormData } from '@/types';
import {
  WHATSAPP_NUMBER,
  createConsultationMessage,
  createWhatsAppLink,
} from '@/lib/whatsapp';

const BUDGET_OPTIONS = [
  { value: '', label: 'Select budget (optional)' },
  { value: 'under_50m', label: 'Under ₦50M' },
  { value: '50m_100m', label: '₦50M – ₦100M' },
  { value: '100m_200m', label: '₦100M – ₦200M' },
  { value: '200m_500m', label: '₦200M – ₦500M' },
  { value: '500m_1b', label: '₦500M – ₦1B' },
  { value: 'over_1b', label: 'Over ₦1B' },
];

const PROPERTY_TYPE_OPTIONS = [
  { value: '', label: 'Property type (optional)' },
  { value: 'house', label: 'House' },
  { value: 'apartment', label: 'Apartment' },
  { value: 'villa', label: 'Villa' },
  { value: 'townhouse', label: 'Townhouse' },
  { value: 'condo', label: 'Condo' },
  { value: 'land', label: 'Land' },
  { value: 'commercial', label: 'Commercial' },
];

export default function CTASection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const whatsappHref = createWhatsAppLink(
    createConsultationMessage('property consultation', name.trim() || undefined)
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (name.trim().length < 2) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setErrorMessage('Please enter a valid phone number.');
      return;
    }

    setStatus('submitting');
    try {
      const payload: ContactFormData = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject: 'Consultation Request',
        message: 'Requested a property consultation from the home page.',
        contact_type: 'consultation',
        ...(propertyType ? { property_type: propertyType } : {}),
        ...(budgetRange ? { budget_range: budgetRange } : {}),
      };

      await contactsAPI.createContact(payload);
      setStatus('sent');
      setName('');
      setEmail('');
      setPhone('');
      setPropertyType('');
      setBudgetRange('');
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string; message?: string } } })?.response?.data
          ?.detail ??
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrorMessage(
        detail || 'Could not submit your request right now. Please try WhatsApp instead.'
      );
      setStatus('error');
    }
  };

  return (
    <section
      className="bg-white px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
      aria-labelledby="contact-cta-heading"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 rounded-3xl bg-green-950 p-6 text-white shadow-xl sm:p-10 lg:grid-cols-[1.05fr_0.95fr] lg:p-14">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-green-200">
            Personal property consultation
          </p>
          <h2
            id="contact-cta-heading"
            className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl"
          >
            Tell us what you&apos;re looking for.
          </h2>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-green-50/90">
            Share your preferred area and budget to request a callback from the XlideLand team, or
            message us directly on WhatsApp for immediate guidance.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              asChild
              className="min-h-12 bg-white px-6 font-semibold text-green-950 hover:bg-green-50"
            >
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="mr-2 h-5 w-5" aria-hidden="true" />
                Chat on WhatsApp
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              className="min-h-12 border-white/60 bg-transparent px-6 font-semibold text-white hover:bg-white/10 hover:text-white"
            >
              <a href={`tel:${WHATSAPP_NUMBER.replace(/[^\d+]/g, '')}`}>
                <Phone className="mr-2 h-4 w-4" aria-hidden="true" />
                Call {WHATSAPP_NUMBER}
              </a>
            </Button>
            <Button
              asChild
              variant="ghost"
              className="min-h-12 px-5 font-semibold text-green-100 hover:bg-white/10 hover:text-white"
            >
              <Link href="/contact">Full contact page</Link>
            </Button>
          </div>
        </div>

        {/* Consultation Form Card */}
        <div className="rounded-2xl bg-white p-6 text-gray-900 shadow-2xl sm:p-8">
          <div className="flex items-center gap-2.5 text-green-800">
            <Calendar className="h-5 w-5" aria-hidden="true" />
            <h3 className="text-xl font-semibold text-gray-950">Request a callback</h3>
          </div>
          <p className="mt-1 text-sm text-gray-700">
            Leave your contact details and preferences—our team will follow up directly.
          </p>

          {status === 'sent' && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-950"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-700" aria-hidden="true" />
              <p>Consultation request received. The XlideLand team will reach out shortly.</p>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
              <p>{errorMessage}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="cta-name" className="mb-1 block text-sm font-medium text-gray-800">
                Full name
              </label>
              <Input
                id="cta-name"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-11 bg-white text-gray-950"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cta-email" className="mb-1 block text-sm font-medium text-gray-800">
                  Email
                </label>
                <Input
                  id="cta-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-11 bg-white text-gray-950"
                />
              </div>
              <div>
                <label htmlFor="cta-phone" className="mb-1 block text-sm font-medium text-gray-800">
                  Phone / WhatsApp
                </label>
                <Input
                  id="cta-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+234 ..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="min-h-11 bg-white text-gray-950"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cta-type" className="mb-1 block text-sm font-medium text-gray-800">
                  Property type
                </label>
                <select
                  id="cta-type"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800"
                >
                  {PROPERTY_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cta-budget" className="mb-1 block text-sm font-medium text-gray-800">
                  Budget range
                </label>
                <select
                  id="cta-budget"
                  value={budgetRange}
                  onChange={(e) => setBudgetRange(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-800"
                >
                  {BUDGET_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Button
              type="submit"
              disabled={status === 'submitting'}
              className="min-h-12 w-full bg-green-800 font-semibold text-white hover:bg-green-900"
            >
              {status === 'submitting' ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Sending request…
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                  Request consultation
                </>
              )}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
