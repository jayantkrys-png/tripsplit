import type { Metadata } from 'next';
import { Instrument_Sans } from 'next/font/google';
import './globals.css';
import { getSessionUser } from '@/lib/auth';

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'TripSplit | Plan together. Travel further. Split fairly.',
  description:
    'A shared workspace for group trips: build multi-stop routes, track expenses in whole paise, and settle fairly.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSessionUser();
  const motionAttr = user && user.motionEnabled === false ? 'off' : 'on';

  return (
    <html lang="en" className={instrumentSans.variable} data-motion={motionAttr}>
      <body className="min-h-screen bg-[#F5EEE4] text-[#231510] antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
