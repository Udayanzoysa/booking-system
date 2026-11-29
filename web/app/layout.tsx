import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import { LanguageProvider } from '../lib/i18n';
import './globals.css';
import './calendar.css';
import './bookings.css';
import './operations.css';
import './invoices.css';

export const metadata: Metadata = {
  title: 'Techwing Arena | Indoor Cricket Bookings',
  description: 'Booking calendar and venue operations for indoor cricket.',
  icons: { icon: '/icon.svg', shortcut: '/icon.svg', apple: '/icon.svg' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><LanguageProvider>{children}</LanguageProvider></body></html>;
}
