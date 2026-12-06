import React from 'react';
import type { Metadata } from 'next';
import HeroSection from '@/components/sections/HeroSection';
import FeaturedProperties from '@/components/sections/FeaturedProperties';
import BrowseIntentSection from '@/components/sections/BrowseIntentSection';
import BrowseAreasSection from '@/components/sections/BrowseAreasSection';
import HowItWorksSection from '@/components/sections/HowItWorksSection';
import AboutSection from '@/components/sections/AboutSection';
import FAQSection from '@/components/sections/FAQSection';
import CTASection from '@/components/sections/CTASection';
import { getFeaturedListings } from '@/lib/server/featuredListings';

export const metadata: Metadata = {
  title: 'Homes in Lagos & Abuja',
  description: 'Explore real property listings in Lagos and Abuja with XlideLand.',
};

// Rebuild the cached page in the background at most every 10 minutes, so
// visitors never wait for the API to wake up to see featured listings.
export const revalidate = 600;

export default async function Home() {
  const featured = await getFeaturedListings();

  return (
    <main className="min-h-screen">
      <HeroSection />
      <FeaturedProperties initialData={featured} />
      <BrowseIntentSection />
      <BrowseAreasSection />
      <HowItWorksSection />
      <AboutSection />
      <FAQSection />
      <CTASection />
    </main>
  );
}
