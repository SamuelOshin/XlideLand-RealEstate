import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Speak with XlideLand about properties in Lagos and Abuja.',
};

export default function ContactLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
