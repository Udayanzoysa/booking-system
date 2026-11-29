import type { Metadata } from 'next';
import '@fontsource/barlow-condensed/800-italic.css';
import '@fontsource-variable/dm-sans';
import ClubLanding from '../components/club/ClubLanding';
import './club.css';

export const metadata: Metadata = {
  title: 'Strikz Club Homagama | Indoor Soft Ball Cricket Ground Pitipana (Near NSBM)',
  description: '24-hour indoor soft ball cricket turf in Pitipana, Homagama near NSBM & Kottawa. Book Full Turf online with instant availability, advance payment & fixed weekend night slots. හෝමාගම පිටිපන NSBM අසල ගෘහස්ථ සොෆ්ට් බෝල් ක්‍රිකට් ක්‍රීඩාංගණය.',
  keywords: [
    'indoor cricket homagama',
    'indoor soft ball cricket pitipana',
    'indoor cricket near nsbm',
    'soft ball cricket ground homagama',
    'strikz club homagama',
    'cricket turf booking kottawa',
    '24 hour indoor cricket sri lanka',
    'හෝමාගම ඉන්ඩෝර් ක්‍රිකට්',
    'පිටිපන සොෆ්ට් බෝල් ක්‍රිකට් ග්‍රවුන්ඩ්',
    'NSBM අසල ක්‍රිකට් පිටිය',
  ],
  alternates: { canonical: 'https://strikzclub.techwing.cloud/' },
  openGraph: {
    title: 'Strikz Club | Indoor Soft Ball Cricket Turf — Pitipana, Homagama',
    description: 'Open 24 hours for indoor soft ball cricket near NSBM, Pitipana, Homagama. Check live slots, drag to select hours & confirm online.',
    url: 'https://strikzclub.techwing.cloud/',
    type: 'website',
    locale: 'en_LK',
    alternateLocale: ['si_LK'],
    siteName: 'Strikz Club Homagama',
    images: [{ url: '/strikz/images/softball-cricket.webp', width: 1024, height: 764, alt: 'Strikz Club indoor soft ball cricket bat and tennis ball on turf' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Strikz Club | Indoor Soft Ball Cricket Turf — Pitipana, Homagama',
    description: 'Open 24 hours for indoor soft ball cricket near NSBM, Pitipana, Homagama.',
    images: ['/strikz/images/softball-cricket.webp'],
  },
};

const structuredData = [
  {
    '@context': 'https://schema.org',
    '@type': 'SportsActivityLocation',
    name: 'Strikz Club — Indoor Soft Ball Cricket Arena',
    alternateName: 'Strikz Club පිටිපන හෝමාගම සොෆ්ට් බෝල් ක්‍රිකට් ක්‍රීඩාංගණය',
    url: 'https://strikzclub.techwing.cloud/',
    image: 'https://strikzclub.techwing.cloud/strikz/images/softball-cricket.webp',
    hasMap: 'https://www.google.com/maps/search/?api=1&query=Strikz+Club+Pitipana+Homagama',
    telephone: '+94701261966',
    sport: 'Soft Ball Cricket',
    openingHours: 'Mo-Su 00:00-23:59',
    priceRange: 'LKR 3,000+',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Pitipana, near NSBM Green University',
      addressLocality: 'Homagama',
      addressRegion: 'Western Province',
      addressCountry: 'LK',
    },
    areaServed: ['Pitipana', 'Homagama', 'Kottawa', 'NSBM Green University', 'Godagama', 'Maharagama'],
    potentialAction: {
      '@type': 'ReserveAction',
      target: 'https://strikzclub.techwing.cloud/book?sport=cricket',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Where is Strikz Club indoor soft ball cricket ground located? (Strikz Club පිහිටා ඇත්තේ කොහේද?)',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Strikz Club is in Pitipana, Homagama near NSBM Green University, easily reachable from High Level Road, Kottawa, and Godagama. NSBM හරිත සරසවිය අසල පිටිපන, හෝමාගම පිහිටා ඇත.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is the hourly price and weekend night schedule? (පැයක ගාස්තුව සහ සති අන්ත වේලාවන් කෙසේද?)',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Full Turf indoor soft ball cricket starts from LKR 3,000/hour (රු. 3,000 සිට). Open 24 hours: weekdays allow 1-hour+ slots; weekends after 5 PM run in fixed 2-hour blocks (5–7 PM, 7–9 PM, 9–11 PM, 11 PM–1 AM).',
        },
      },
      {
        '@type': 'Question',
        name: 'Is this a soft ball cricket ground? Can we play with tennis or tape balls?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, Full Turf is built for indoor soft ball cricket (tennis ball and tape ball). Hard leather cricket balls are not permitted.',
        },
      },
      {
        '@type': 'Question',
        name: 'When is a booking confirmed? (වෙන්කිරීම තහවුරු වන්නේ කවදාද?)',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Creating a booking places a tentative hold only. Complete advance or full payment (PayHere or bank transfer slip upload) before hold expiry to confirm your ground slot.',
        },
      },
    ],
  },
];

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <ClubLanding />
    </>
  );
}
