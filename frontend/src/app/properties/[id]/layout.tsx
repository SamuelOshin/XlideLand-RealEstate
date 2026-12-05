import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Property details',
};

export default function PropertyLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
