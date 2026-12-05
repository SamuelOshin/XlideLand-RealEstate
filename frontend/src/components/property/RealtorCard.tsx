'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Realtor } from '@/types';
import { WHATSAPP_NUMBER } from '@/lib/whatsapp';
import { Mail, Phone } from 'lucide-react';

interface RealtorCardProps {
  realtor: Realtor | null | undefined;
  listingId: number;
  listingTitle: string;
}

const AGENCY_NAME = 'XlideLand';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');
}

/** "+234 907 661 4145"-style display; dial strings keep only + and digits. */
const dialString = (phone: string) => phone.replace(/[^\d+]/g, '');

const RealtorCard: React.FC<RealtorCardProps> = ({ realtor, listingId, listingTitle }) => {
  const [photoFailed, setPhotoFailed] = useState(false);

  const realtorName = realtor?.name?.trim();
  const name = realtorName || `${AGENCY_NAME} team`;
  // A nameless realtor record still carries the default "Real Estate Agent" title; don't pair it with the team name.
  const title = realtorName ? realtor?.title?.trim() || 'Listing agent' : 'Sales team';
  const photo = !photoFailed && realtor?.photo ? realtor.photo : null;

  // Call the listing's realtor when we have their number; otherwise the agency line.
  const realtorPhone = realtor?.phone?.trim();
  const phone = realtorPhone || WHATSAPP_NUMBER;
  const callLabel = realtorPhone ? `Call ${name.split(' ')[0]}` : `Call ${AGENCY_NAME}`;

  const email = realtor?.email?.trim();
  const mailto = email
    ? `mailto:${email}?subject=${encodeURIComponent(`Inquiry: ${listingTitle} (#${listingId})`)}`
    : null;

  return (
    <div>
      <div className="flex items-center gap-4 mb-5">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo}
            alt=""
            onError={() => setPhotoFailed(true)}
            className="w-16 h-16 rounded-full object-cover flex-shrink-0"
          />
        ) : (
          <div
            aria-hidden="true"
            className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xl font-bold flex-shrink-0"
          >
            {initials(name) || 'X'}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm text-gray-600">Listed by</p>
          <h3 className="text-lg font-bold text-gray-900 truncate">{name}</h3>
          <p className="text-sm text-emerald-800 font-medium">{title}</p>
        </div>
      </div>

      <div className="space-y-3">
        <Button asChild size="lg" className="w-full bg-emerald-700 hover:bg-emerald-800 text-white">
          <a href={`tel:${dialString(phone)}`}>
            <Phone className="h-5 w-5 mr-2" aria-hidden="true" />
            {callLabel}
            <span className="sr-only"> on {phone}</span>
          </a>
        </Button>
        {mailto && (
          <Button
            asChild
            size="lg"
            variant="outline"
            className="w-full bg-white border-2 border-emerald-700 text-emerald-800 hover:bg-emerald-50 hover:text-emerald-900"
          >
            <a href={mailto}>
              <Mail className="h-5 w-5 mr-2" aria-hidden="true" />
              Email {realtor?.name ? name.split(' ')[0] : 'us'}
            </a>
          </Button>
        )}
        <p className="text-xs text-gray-600 text-center">{phone}</p>
      </div>
    </div>
  );
};

export default RealtorCard;
