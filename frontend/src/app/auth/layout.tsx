import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    default: 'Account access',
    template: '%s | XlideLand',
  },
};

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
