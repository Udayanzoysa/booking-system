import type { Metadata } from 'next';
import '@fontsource/barlow-condensed/800-italic.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource-variable/dm-sans';
import CustomerPortal from '../../components/club/CustomerPortal';
import '../customer.css';
import '../customer-booking-layout.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Book Indoor Turf Online | Strikz Club Homagama (24/7 Soft Ball Cricket)',
  description: 'Check live slot availability and book indoor soft ball cricket turf online in Pitipana, Homagama near NSBM. පැය 24 පුරා ගෘහස්ථ ක්‍රිකට් වේලාවන් වෙන් කරන්න.',
  keywords: ['book indoor cricket homagama', 'strikz club booking', 'pitipana cricket turf booking', 'nsbm indoor cricket slots'],
  alternates: { canonical: 'https://strikzclub.techwing.cloud/book' },
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Book Indoor Turf Online | Strikz Club Homagama',
    description: 'Check live slot availability and reserve your indoor soft ball cricket session online.',
    url: 'https://strikzclub.techwing.cloud/book',
    type: 'website',
    locale: 'en_LK',
    siteName: 'Strikz Club Homagama',
    images: [{ url: '/strikz/images/softball-cricket.webp', width: 1024, height: 764, alt: 'Strikz Club indoor soft ball cricket booking' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Book Indoor Turf Online | Strikz Club Homagama',
    description: 'Live 24/7 indoor soft ball cricket booking in Pitipana, Homagama.',
    images: ['/strikz/images/softball-cricket.webp'],
  },
};

export default async function BookPage({ searchParams }: { searchParams: Promise<{ sport?: string }> }) {
  const { sport } = await searchParams;
  return <CustomerPortal initialSport={sport} initialNow={Date.now()}
    tenantSlug={process.env.CUSTOMER_TENANT_SLUG?.trim() || process.env.NEXT_PUBLIC_CUSTOMER_TENANT_SLUG?.trim() || ''}
    branchId={process.env.CUSTOMER_BRANCH_ID?.trim() || process.env.NEXT_PUBLIC_CUSTOMER_BRANCH_ID?.trim() || undefined}/>;
}
