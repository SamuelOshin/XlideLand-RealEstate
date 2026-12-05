'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';
import { contactsAPI } from '@/lib/api';
import { Contact } from '@/types';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { AlertCircle, Building2, Mail, MessageSquare, Phone, RefreshCw } from 'lucide-react';

const PAGE_SIZE = 12;

const statusOptions = [
  { value: 'new', label: 'New' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
] as const;

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ detail?: string; message?: string; error?: string }>(error)) {
    return error.response?.data?.detail
      || error.response?.data?.message
      || error.response?.data?.error
      || error.message
      || 'The inquiry request failed. Please try again.';
  }
  return error instanceof Error ? error.message : 'The inquiry request failed. Please try again.';
}

function formatDate(value?: string): string {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function InquiriesPage() {
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const canManageContacts = user?.is_staff === true;
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadContacts = useCallback(async () => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.replace('/auth/login');
      return;
    }
    if (!canManageContacts) {
      setContacts([]);
      setCount(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await contactsAPI.getContacts({
        ...(status !== 'all' ? { status } : {}),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        page,
      });
      setContacts(response.results);
      setCount(response.count);
    } catch (requestError) {
      console.error('Failed to load inquiry contacts:', requestError);
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, router, canManageContacts, status, debouncedSearch, page]);

  useEffect(() => {
    void loadContacts();
  }, [loadContacts, reload]);

  const updateContactStatus = async (contact: Contact, nextStatus: string) => {
    const contactId = Number(contact.id);
    if (!Number.isSafeInteger(contactId) || contactId <= 0) {
      setError('This inquiry has an invalid record ID and cannot be updated.');
      return;
    }

    setUpdatingId(String(contact.id));
    setError(null);
    try {
      await contactsAPI.updateContact(contactId, { status: nextStatus });
      const statusLabel = statusOptions.find(option => option.value === nextStatus)?.label;
      setContacts(previous => previous.map(item =>
        item.id === contact.id
          ? { ...item, status: nextStatus, status_display: statusLabel }
          : item
      ));
    } catch (requestError) {
      console.error('Failed to update inquiry status:', requestError);
      setError(getErrorMessage(requestError));
    } finally {
      setUpdatingId(null);
    }
  };

  const setStatusFilter = (value: string) => {
    setPage(1);
    setStatus(value);
  };

  const setSearchFilter = (value: string) => {
    setPage(1);
    setSearch(value);
  };

  if (authLoading) {
    return (
      <DashboardLayout>
        <p className="p-8 text-center text-gray-600" role="status">Loading your account…</p>
      </DashboardLayout>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <DashboardLayout>
      <main className="space-y-6">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Inquiries</h1>
            <p className="text-gray-700">
              {canManageContacts
                ? 'Review contact and property inquiries submitted to XlideLand.'
                : 'The shared inquiry inbox is available to staff administrators. Your account cannot view customer contact records.'}
            </p>
          </div>
          {canManageContacts && !loading && !error && (
            <p className="text-sm text-gray-700" aria-live="polite">
              {count} {count === 1 ? 'inquiry' : 'inquiries'}
            </p>
          )}
        </header>

        {canManageContacts ? (
          <>
            <div className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:flex-row">
              <label className="flex-1">
                <span className="sr-only">Search inquiries</span>
                <input
                  type="search"
                  value={search}
                  onChange={event => setSearchFilter(event.target.value)}
                  placeholder="Search by name or email"
                  className="min-h-11 w-full rounded-md border border-gray-300 px-3 text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
                />
              </label>
              <label>
                <span className="sr-only">Filter by inquiry status</span>
                <select
                  value={status}
                  onChange={event => setStatusFilter(event.target.value)}
                  className="min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-gray-900 sm:w-48"
                >
                  <option value="all">All statuses</option>
                  {statusOptions.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
            </div>

            {error && (
              <div className="flex items-start gap-3 rounded-lg border border-red-300 bg-red-50 p-4 text-red-900" role="alert">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div className="flex-1">
                  <p>{error}</p>
                  <button
                    type="button"
                    onClick={() => setReload(value => value + 1)}
                    className="mt-2 inline-flex items-center gap-2 font-semibold underline underline-offset-2"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Try again
                  </button>
                </div>
              </div>
            )}

            <section className="space-y-3" aria-label="Inquiry records" aria-busy={loading}>
              {loading ? (
                <p className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-700" role="status">
                  Loading inquiries…
                </p>
              ) : !error && contacts.length === 0 ? (
                <div className="rounded-lg border border-gray-200 bg-white p-8 text-center">
                  <MessageSquare className="mx-auto mb-3 h-10 w-10 text-gray-500" aria-hidden="true" />
                  <h2 className="font-semibold text-gray-900">No inquiries found</h2>
                  <p className="mt-1 text-gray-700">
                    {search || status !== 'all'
                      ? 'Try a different search or status filter.'
                      : 'Submitted inquiries will appear here. No sample records are used.'}
                  </p>
                </div>
              ) : !error ? (
                contacts.map(contact => (
                  <article key={contact.id} className="space-y-3 rounded-lg border border-gray-200 bg-white p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-semibold text-gray-900">{contact.subject || contact.name}</h2>
                        <p className="text-sm text-gray-700">
                          {contact.contact_type_display || contact.contact_type || 'Inquiry'} · {formatDate(contact.contact_date)}
                        </p>
                      </div>
                      <label className="flex items-center gap-2 text-sm text-gray-800">
                        <span>Status</span>
                        <select
                          aria-label={`Update status for ${contact.name}'s inquiry`}
                          value={contact.status || 'new'}
                          disabled={updatingId === String(contact.id)}
                          onChange={event => void updateContactStatus(contact, event.target.value)}
                          className="min-h-10 rounded-md border border-gray-300 bg-white px-2"
                        >
                          {statusOptions.map(option => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                      <a className="inline-flex items-center gap-2 text-green-900 underline underline-offset-2" href={`mailto:${contact.email}`}>
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        {contact.email}
                      </a>
                      {contact.phone && (
                        <a className="inline-flex items-center gap-2 text-green-900 underline underline-offset-2" href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>
                          <Phone className="h-4 w-4" aria-hidden="true" />
                          {contact.phone}
                        </a>
                      )}
                    </div>

                    {contact.listing && (
                      <p className="inline-flex items-center gap-2 text-sm text-gray-800">
                        <Building2 className="h-4 w-4" aria-hidden="true" />
                        {contact.listing}
                      </p>
                    )}
                    {contact.message && (
                      <p className="whitespace-pre-wrap rounded-md bg-gray-50 p-3 text-gray-900">{contact.message}</p>
                    )}
                  </article>
                ))
              ) : null}
            </section>

            {!loading && count > PAGE_SIZE && (
              <nav className="flex items-center justify-between" aria-label="Inquiry pages">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage(current => Math.max(1, current - 1))}
                  className="min-h-11 rounded-md border border-gray-300 px-4 font-medium text-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-700">
                  Page {page} of {Math.ceil(count / PAGE_SIZE)}
                </span>
                <button
                  type="button"
                  disabled={page >= Math.ceil(count / PAGE_SIZE)}
                  onClick={() => setPage(current => current + 1)}
                  className="min-h-11 rounded-md border border-gray-300 px-4 font-medium text-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </nav>
            )}
          </>
        ) : (
          <div className="rounded-lg border border-gray-200 bg-white p-8 text-center">
            <MessageSquare className="mx-auto mb-3 h-10 w-10 text-gray-500" aria-hidden="true" />
            <h2 className="font-semibold text-gray-900">Inbox access unavailable</h2>
            <p className="mt-1 text-gray-700">
              The current API does not provide a realtor-scoped inquiry inbox. Contact records are not shown to this account.
            </p>
          </div>
        )}
      </main>
    </DashboardLayout>
  );
}
