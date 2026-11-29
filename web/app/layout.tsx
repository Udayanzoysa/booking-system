import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import { LanguageProvider } from '../lib/i18n';
import './globals.css';
import './calendar.css';
import './bookings.css';
import './operations.css';
import './invoices.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#141816',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://strikzclub.techwing.cloud'),
  title: 'Strikz Club Homagama | 24-Hour Indoor Soft Ball Cricket Turf',
  description: 'Book Full Turf 24/7 for indoor soft ball cricket in Pitipana, Homagama near NSBM Green University. හෝමාගම පිටිපන පැය 24 ගෘහස්ථ සොෆ්ට් බෝල් ක්‍රිකට් ක්‍රීඩාංගණය.',
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Strikz Club Homagama | 24-Hour Indoor Soft Ball Cricket Turf',
    description: 'Book Full Turf 24/7 for indoor soft ball cricket in Pitipana, Homagama near NSBM Green University.',
    url: 'https://strikzclub.techwing.cloud/',
    siteName: 'Strikz Club Homagama',
    locale: 'en_LK',
    type: 'website',
    images: [{ url: '/strikz/images/softball-cricket.webp', width: 1024, height: 764, alt: 'Strikz Club indoor soft ball cricket bat and tennis ball on turf' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Strikz Club Homagama | 24-Hour Indoor Soft Ball Cricket Turf',
    description: 'Open 24 hours in Pitipana, Homagama near NSBM. Check live slots and book online.',
    images: ['/strikz/images/softball-cricket.webp'],
  },
  icons: { icon: '/icon.svg', shortcut: '/icon.svg', apple: '/icon.svg' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><LanguageProvider>{children}</LanguageProvider></body></html>;
}
