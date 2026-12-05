import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Properties in Lagos & Abuja',
  description: 'Search available property listings with XlideLand.',
};

export default function PropertiesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
