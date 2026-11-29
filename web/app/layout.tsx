import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import { LanguageProvider } from '../lib/i18n';
import './globals.css';
import './calendar.css';
import './bookings.css';
import './operations.css';
import './invoices.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://strikzclub.techwing.cloud'),
  title: 'Strikz Club Homagama | 24-Hour Indoor Soft Ball Cricket Turf',
  description: 'Book Full Turf 24/7 for indoor soft ball cricket in Pitipana, Homagama near NSBM Green University. හෝමාගම පිටිපන පැය 24 ගෘහස්ථ සොෆ්ට් බෝල් ක්‍රිකට් ක්‍රීඩාංගණය.',
  icons: { icon: '/icon.svg', shortcut: '/icon.svg', apple: '/icon.svg' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><LanguageProvider>{children}</LanguageProvider></body></html>;
}
