'use client';

import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { contactsAPI } from '@/lib/api';
import { createWhatsAppLink, createPropertyInquiryMessage } from '@/lib/whatsapp';
import { AlertCircle, CheckCircle2, Loader2, MessageSquare, Send } from 'lucide-react';

interface PropertyInquiryFormProps {
  listingId: number;
  listingTitle: string;
  /** Who will reply, e.g. the listing realtor's first name. */
  replierName?: string;
}

type Field = 'name' | 'email' | 'phone' | 'message';
type Values = Record<Field, string>;
type Errors = Partial<Record<Field, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values: Values): Errors {
  const errors: Errors = {};
  if (values.name.trim().length < 2) errors.name = 'Enter your name.';
  if (!values.email.trim()) errors.email = 'Enter your email address.';
  else if (!EMAIL_RE.test(values.email.trim())) errors.email = 'Enter an email address like name@example.com.';
  const digits = values.phone.replace(/\D/g, '');
  if (!digits) errors.phone = 'Enter a phone number so we can call you back.';
  else if (digits.length < 7 || digits.length > 15) errors.phone = 'Enter a full phone number, e.g. 0803 123 4567.';
  if (values.message.trim().length > 2000) errors.message = 'Keep your message under 2,000 characters.';
  return errors;
}

/** Map DRF field errors ({ errors: { email: ["..."] } } or { email: ["..."] }) onto our fields. */
function serverFieldErrors(data: unknown): Errors {
  if (!data || typeof data !== 'object') return {};
  const source = ((data as Record<string, unknown>).errors ?? data) as Record<string, unknown>;
  const errors: Errors = {};
  (['name', 'email', 'phone', 'message'] as Field[]).forEach(field => {
    const value = source[field];
    const text = Array.isArray(value) ? value[0] : value;
    if (typeof text === 'string' && text) errors[field] = text;
  });
  return errors;
}

const PropertyInquiryForm = forwardRef<HTMLFormElement, PropertyInquiryFormProps>(
  ({ listingId, listingTitle, replierName }, ref) => {
    const uid = useId();
    const fid = (f: Field) => `${uid}-${f}`;
    const { user } = useAuth();

    const defaultMessage = `I'm interested in ${listingTitle}. Is it still available, and when could I view it?`;
    const [values, setValues] = useState<Values>({ name: '', email: '', phone: '', message: defaultMessage });
    const [errors, setErrors] = useState<Errors>({});
    const [submitted, setSubmitted] = useState(false);
    const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
    const [failure, setFailure] = useState('');
    const fieldRefs = useRef<Partial<Record<Field, HTMLInputElement | HTMLTextAreaElement | null>>>({});
    const successRef = useRef<HTMLDivElement>(null);

    // Prefill from the signed-in account without overwriting anything typed.
    useEffect(() => {
      if (!user) return;
      setValues(prev => ({
        ...prev,
        name: prev.name || [user.first_name, user.last_name].filter(Boolean).join(' '),
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
      }));
    }, [user]);

    useEffect(() => {
      if (status === 'sent') successRef.current?.focus();
    }, [status]);

    const update = (field: Field, value: string) => {
      const next = { ...values, [field]: value };
      setValues(next);
      // After the first submit attempt, re-check as the visitor fixes things.
      if (submitted) setErrors(validate(next));
    };

    const focusFirstError = (errs: Errors) => {
      const first = (['name', 'email', 'phone', 'message'] as Field[]).find(f => errs[f]);
      if (first) fieldRefs.current[first]?.focus();
    };

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (status === 'sending') return;
      setSubmitted(true);
      const clientErrors = validate(values);
      setErrors(clientErrors);
      if (Object.keys(clientErrors).length) {
        focusFirstError(clientErrors);
        return;
      }

      setStatus('sending');
      setFailure('');
      try {
        await contactsAPI.createContact({
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          message: values.message.trim(),
          contact_type: 'property',
          subject: `Inquiry about ${listingTitle}`,
          listing: listingTitle,
          listing_id: listingId,
          ...(user?.id ? { user_id: user.id } : {}),
        });
        setStatus('sent');
      } catch (err: unknown) {
        const response = (err as { response?: { status?: number; data?: unknown } })?.response;
        const fieldErrs = response?.status === 400 ? serverFieldErrors(response.data) : {};
        if (Object.keys(fieldErrs).length) {
          setErrors(fieldErrs);
          setStatus('idle');
          focusFirstError(fieldErrs);
          return;
        }
        setStatus('failed');
        setFailure(
          response
            ? "We couldn't send your message. Please try again, or message us on WhatsApp."
            : "You seem to be offline, or our server is starting up. Your message hasn't been sent. Try again in a moment."
        );
      }
    };

    const whatsappHref = createWhatsAppLink(
      createPropertyInquiryMessage(listingTitle, listingId, values.name.trim() || undefined)
    );

    if (status === 'sent') {
      return (
        <div ref={successRef} tabIndex={-1} role="status" className="text-center py-4 outline-none">
          <CheckCircle2 className="h-12 w-12 text-emerald-700 mx-auto mb-3" aria-hidden="true" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">Message sent</h3>
          <p className="text-gray-700 mb-1">
            {replierName ? `${replierName} will` : "We'll"} reply about <span className="font-medium">{listingTitle}</span> at{' '}
            <span className="font-medium break-all">{values.email.trim()}</span> or by phone.
          </p>
          <p className="text-sm text-gray-600 mb-6">Want a faster answer? Message us on WhatsApp too.</p>
          <div className="flex flex-col gap-3">
            <Button asChild className="w-full h-12 bg-emerald-700 hover:bg-emerald-800 text-white">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageSquare className="h-5 w-5 mr-2" aria-hidden="true" />
                Continue on WhatsApp
              </a>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full h-12 bg-white"
              onClick={() => { setStatus('idle'); setSubmitted(false); setValues(v => ({ ...v, message: defaultMessage })); }}
            >
              Send another message
            </Button>
          </div>
        </div>
      );
    }

    const describedBy = (f: Field, hint?: string) =>
      [hint, errors[f] ? `${fid(f)}-error` : null].filter(Boolean).join(' ') || undefined;

    const errorText = (f: Field) =>
      errors[f] ? (
        <p id={`${fid(f)}-error`} className="mt-1.5 flex items-start gap-1.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
          {errors[f]}
        </p>
      ) : null;

    const inputClass = (f: Field) =>
      `h-12 text-base bg-white text-gray-900 placeholder:text-gray-500 rounded-xl border-2 ${
        errors[f] ? 'border-red-500 focus:border-red-600 focus:ring-red-100' : 'border-gray-300 focus:border-emerald-600 focus:ring-emerald-100'
      } focus:ring-4`;

    return (
      <form ref={ref} onSubmit={handleSubmit} noValidate className="space-y-4" aria-label={`Request information about ${listingTitle}`}>
        <div>
          <label htmlFor={fid('name')} className="block text-sm font-medium text-gray-800 mb-1.5">Your name</label>
          <Input
            id={fid('name')}
            ref={el => { fieldRefs.current.name = el; }}
            autoComplete="name"
            value={values.name}
            onChange={e => update('name', e.target.value)}
            aria-invalid={!!errors.name}
            aria-describedby={describedBy('name')}
            className={inputClass('name')}
          />
          {errorText('name')}
        </div>

        <div>
          <label htmlFor={fid('email')} className="block text-sm font-medium text-gray-800 mb-1.5">Email</label>
          <Input
            id={fid('email')}
            ref={el => { fieldRefs.current.email = el; }}
            type="email"
            autoComplete="email"
            inputMode="email"
            value={values.email}
            onChange={e => update('email', e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={describedBy('email')}
            className={inputClass('email')}
          />
          {errorText('email')}
        </div>

        <div>
          <label htmlFor={fid('phone')} className="block text-sm font-medium text-gray-800 mb-1.5">Phone</label>
          <Input
            id={fid('phone')}
            ref={el => { fieldRefs.current.phone = el; }}
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="0803 123 4567"
            value={values.phone}
            onChange={e => update('phone', e.target.value)}
            aria-invalid={!!errors.phone}
            aria-describedby={describedBy('phone')}
            className={inputClass('phone')}
          />
          {errorText('phone')}
        </div>

        <div>
          <label htmlFor={fid('message')} className="block text-sm font-medium text-gray-800 mb-1.5">Message</label>
          <textarea
            id={fid('message')}
            ref={el => { fieldRefs.current.message = el; }}
            rows={4}
            value={values.message}
            onChange={e => update('message', e.target.value)}
            aria-invalid={!!errors.message}
            aria-describedby={describedBy('message')}
            className={`w-full px-4 py-3 text-base text-gray-900 rounded-xl border-2 resize-y bg-white focus:outline-none focus:ring-4 ${
              errors.message ? 'border-red-500 focus:border-red-600 focus:ring-red-100' : 'border-gray-300 focus:border-emerald-600 focus:ring-emerald-100'
            }`}
          />
          {errorText('message')}
        </div>

        {status === 'failed' && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
            <div>
              <p>{failure}</p>
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-medium underline underline-offset-2">
                Message us on WhatsApp instead
              </a>
            </div>
          </div>
        )}

        <Button
          type="submit"
          disabled={status === 'sending'}
          aria-disabled={status === 'sending'}
          className="w-full h-12 text-base font-semibold rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-80"
        >
          {status === 'sending' ? (
            <>
              <Loader2 className="h-5 w-5 mr-2 animate-spin" aria-hidden="true" />
              Sending…
            </>
          ) : (
            <>
              <Send className="h-5 w-5 mr-2" aria-hidden="true" />
              {status === 'failed' ? 'Try again' : 'Send message'}
            </>
          )}
        </Button>
        <p className="text-xs text-gray-600 text-center">
          We only use your details to reply about this property.
        </p>
      </form>
    );
  }
);

PropertyInquiryForm.displayName = 'PropertyInquiryForm';

export default PropertyInquiryForm;
