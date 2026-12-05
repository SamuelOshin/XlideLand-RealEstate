'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { ReactNode } from 'react';
import Header from './Header';
import Footer from './Footer';

interface ConditionalLayoutProps {
  children: ReactNode;
}

export default function ConditionalLayout({ children }: ConditionalLayoutProps) {
  const pathname = usePathname();
  const isDashboardPage = pathname?.startsWith('/dashboard');
  const isAuthPage = pathname?.startsWith('/auth');

  useEffect(() => {
    if (!pathname) return;
    const titles: Record<string, string> = {
      '/': 'Homes in Lagos & Abuja',
      '/properties': 'Properties in Lagos & Abuja',
      '/about': 'About the Agency',
      '/contact': 'Contact',
      '/auth/login': 'Sign in',
      '/auth/register': 'Create an account',
      '/dashboard': 'Dashboard',
      '/dashboard/properties/saved': 'Saved properties',
      '/dashboard/properties/listed': 'Your listings',
      '/dashboard/inquiries': 'Inquiries',
      '/dashboard/messages': 'Messages',
      '/dashboard/profile': 'Profile',
      '/dashboard/settings': 'Settings',
    };
    const segments = pathname.split('/').filter(Boolean);
    const fallbackTitle = segments
      .map((segment) => segment.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()))
      .join(' · ');
    const title = pathname.startsWith('/properties/') && segments.length > 1
      ? 'Property details'
      : titles[pathname] || fallbackTitle || 'Home';
    document.title = `${title} | XlideLand`;
  }, [pathname]);

  return (
    <>
      <a
        href="#main-content"
        className="fixed left-4 top-4 z-[100] -translate-y-20 rounded-lg bg-white px-4 py-3 font-semibold text-green-900 shadow-lg focus:translate-y-0 focus:outline-none focus:ring-2 focus:ring-green-800"
      >
        Skip to content
      </a>
      {!isDashboardPage && !isAuthPage && <Header />}
      <div id="main-content" tabIndex={-1}>
        {children}
      </div>
      {!isDashboardPage && !isAuthPage && <Footer />}
    </>
  );
}
