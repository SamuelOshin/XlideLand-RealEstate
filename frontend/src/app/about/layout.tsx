import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About the Agency',
  description: 'Meet XlideLand, a boutique property agency serving Lagos and Abuja.',
};

export default function AboutLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
