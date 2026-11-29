'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Language = 'en' | 'si';

const STORAGE_KEY = 'strikz-lang';

const strings = {
  en: {
    // Shared & toggle
    langLabel: 'Language',
    bookASlot: 'Book a slot',
    backToClub: 'Back to club',
    signOut: 'Sign out',
    playerSignIn: 'Player sign in',
    needHelp: 'Need a hand?',
    callClub: 'Call',

    // Landing page
    navHome: 'Home',
    navSports: 'Sports',
    navArena: 'The arena',
    navFaq: 'FAQs',
    heroTitle1: 'GAME ON.',
    heroTitle2: 'LIGHTS ON.',
    heroLead1: 'Indoor soft ball cricket, around the clock.',
    heroLead2: 'Bring your squad to the turf near NSBM.',
    heroCta: 'Book your slot',
    heroExplore: 'Explore sports',
    open24Hours: 'Open 24 hours',
    pauseTour: 'Pause tour',
    playTour: 'Play tour',
    sportsEyebrow: 'The sports',
    sportsTitle1: 'PICK YOUR ',
    sportsTitle2: 'GAME.',
    sportsIntro1: 'Choose your sport and bring your squad.',
    sportsIntro2: 'We’ll see you on the turf.',
    cricketTitle: 'Soft Ball Cricket',
    cricketDesc: 'Find your next soft ball cricket session',
    futsalTitle: 'Football / Futsal',
    futsalDesc: 'Indoor football & futsal — coming soon',
    comingSoon: 'Coming soon',
    arenaEyebrow: 'The arena',
    arenaTitle1: 'FIND THE',
    arenaTitle2: 'ARENA.',
    arenaDesc: 'Look for the Strikz Club sign in Pitipana, Homagama, near NSBM. The covered turf is open for indoor soft ball cricket day and night.',
    playingHours: 'Playing hours',
    playingHoursVal: '24 hours daily',
    location: 'Location',
    locationVal: 'Pitipana, Homagama',
    getDirections: 'Get directions',
    faqEyebrow: 'Booking help',
    faqTitle1: 'COURT',
    faqTitle2: 'QUESTIONS.',
    faqQ1: 'Where is Strikz Club?',
    faqA1: 'Strikz Club is in Pitipana, Homagama, near NSBM. Use the directions link in the arena section to find the venue.',
    faqQ2: 'Can we play late at night?',
    faqA2: 'Yes. On weekdays, select 1-hour or multi-hour ranges. On weekends, evening and night sessions run in fixed 2-hour blocks (5–7 PM, 7–9 PM, 9–11 PM, and 11 PM–1 AM).',
    faqQ3: 'How do I book soft ball cricket or futsal?',
    faqA3: 'For soft ball cricket, pick your slot(s) on the booking page and confirm with an advance or full payment. Football / Futsal is coming soon—call 070 126 1966 for updates.',
    faqQ4: 'When is my slot confirmed?',
    faqA4: 'Creating a reservation places a tentative hold only. Your slot is confirmed once payment (or bank transfer slip verification) is completed before the hold expires.',
    footerTagline: '24-hour indoor soft ball cricket arena',
    footerExplore: 'Explore',
    footerBookings: 'Bookings',

    // Customer portal (/book)
    eyebrowArena: 'FULL TURF · HOMAGAMA',
    bookHeading1: 'BOOK YOUR ',
    bookHeading2: 'NEXT GAME.',
    bookSubheading: 'Drag or tap slots to pick your time. Confirm by paying or uploading your transfer slip.',
    tabBookSession: 'Book a session',
    tabMyBookings: 'My bookings',
    futsalComingSoon: 'Football / Futsal is coming soon at Strikz Club. Soft ball cricket slots are open for online booking now, or call',
    arrangeTitle: 'Arrange your session with the club',
    arrangeDesc: 'Call to check available times and prices.',
    connectGoogle: 'Connect Google',
    googleConnected: 'Google connected',
    wallet: 'Wallet',
    signIn: 'Sign in',
    createAccount: 'Create account',
    welcomeBack: 'WELCOME BACK.',
    joinGame: 'JOIN THE GAME.',
    authIntro: 'Sign in to reserve Full Turf or manage your bookings.',
    fullName: 'Full name',
    emailAddress: 'Email address',
    mobileNumber: 'Mobile number',
    mobilePlaceholder: 'e.g. 077 123 4567',
    password: 'Password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    passwordHint8: 'Use at least 8 characters for your password.',
    creatingAccount: 'Connecting…',
    createPlayerAccount: 'Create player account',
    needHelpBooking: 'Need help with your booking?',

    // Calendar & booking panel
    liveBookingCalendar: 'Live booking calendar',
    availableSingle: 'available session',
    availablePlural: 'available sessions',
    dayView: 'Day',
    weekView: 'Week',
    todayBtn: 'Today',
    legendAvailable: 'Book online',
    legendCall: 'Call club',
    legendBooked: 'Already booked',
    legendUnavailable: 'Unavailable',
    bookYourSession: 'Book your session',
    yourGameYourTime: 'YOUR GAME, YOUR TIME',
    arenaLabel: 'Arena',
    bookingDate: 'Booking date',
    startTime: 'Start time',
    endTime: 'End time',
    weekendSlot: 'Weekend night block (2 hrs min)',
    weekendFixedNote: 'Weekends from 5 PM use fixed 2-hour blocks (5–7 PM, 7–9 PM, 9–11 PM, 11 PM–1 AM).',
    dragHint: 'Tip: click & drag across slots to select multiple hours.',
    indoorGround: 'Indoor Ground',
    sessionTotal: 'Session total',
    availableTag: 'Available',
    callToArrange: 'Call to arrange',
    chooseTime: 'Choose a time',
    continueToBooking: 'Continue to booking',
    reserveSession: 'Reserve this session',
    checkWithClub: 'Check with the club',
    mobileRequiredBooking: 'Mobile number is required so the club can confirm your slot.',
    assuranceSignedIn: 'After reserving, complete payment to confirm your slot',
    assuranceGuest: 'Sign in with Google or email to reserve',
    alreadyBooked: 'Already booked',
    pastSession: 'Past session',
    callClubStatus: 'Available · Call club',
    maintenanceStatus: 'Maintenance',
    contactClubStatus: 'Contact club',

    // Bookings list & dialog
    currentUpcoming: 'Current & upcoming bookings',
    allYourBookings: 'All your bookings',
    showUpcoming: 'Show upcoming',
    includeHistory: 'Include booking history',
    loadingBookings: 'Loading your bookings…',
    noUpcoming: 'No upcoming sessions yet',
    noBookingsYet: 'Your next game starts here',
    findSession: 'Find a session',
    viewBooking: 'View booking',
    confirmBooking: 'Confirm booking',
    totalLabel: 'Total',
    paidLabel: 'Paid',
    balanceDueLabel: 'Balance due',
    holdWarningBanner: 'Your time slot is ONLY tentatively held — it is NOT confirmed yet. Pay or upload your bank slip before the hold expires to confirm this booking.',
    holdExpiresAt: 'Hold expires at',
    holdExpired: 'Hold expired',
    transferSlipLabel: 'Transfer slip',
    slipPending: 'Awaiting review',
    slipApproved: 'Approved',
    slipRejected: 'Rejected',
    slipNotSubmitted: 'Not submitted',
    staffNote: 'Staff note',

    // Checkout
    checkoutTitle: 'Confirm your booking',
    checkoutSubtitle: 'Complete an advance or full payment to confirm your session.',
    paymentAmountChoice: 'Payment amount',
    payAdvance: 'Pay advance',
    payFull: 'Pay full amount',
    customAmount: 'Amount to pay',
    payhereLabel: 'PayHere',
    payhereSub: 'Sandbox checkout',
    bankTransferLabel: 'Bank transfer',
    bankTransferSub: 'Upload your transfer slip',
    submitSlip: 'Submit slip for review',
    uploading: 'Uploading…',
    continuePayHere: 'Continue to PayHere',
  },
  si: {
    langLabel: 'භාෂාව',
    bookASlot: 'වේලාවක් වෙන් කරන්න',
    backToClub: 'මුල් පිටුවට',
    signOut: 'පිටවන්න',
    playerSignIn: 'ක්‍රීඩක පිවිසුම',
    needHelp: 'උදව් අවශ්‍යද?',
    callClub: 'අමතන්න',

    navHome: 'මුල් පිටුව',
    navSports: 'ක්‍රීඩා',
    navArena: 'ක්‍රීඩාංගණය',
    navFaq: 'ප්‍රශ්න',
    heroTitle1: 'GAME ON.',
    heroTitle2: 'LIGHTS ON.',
    heroLead1: 'පැය 24 පුරා ගෘහස්ථ සොෆ්ට් බෝල් ක්‍රිකට්.',
    heroLead2: 'NSBM අසල පිටිපන ටර්ෆ් ක්‍රීඩාංගණයට ඔබේ කණ්ඩායම සමඟ එන්න.',
    heroCta: 'වේලාවක් වෙන් කරන්න',
    heroExplore: 'ක්‍රීඩා බලන්න',
    open24Hours: 'පැය 24ම විවෘතයි',
    pauseTour: 'වීඩියෝව නවත්වන්න',
    playTour: 'වීඩියෝව බලන්න',
    sportsEyebrow: 'ක්‍රීඩා',
    sportsTitle1: 'ඔබේ ක්‍රීඩාව ',
    sportsTitle2: 'තෝරන්න.',
    sportsIntro1: 'ඔබේ ක්‍රීඩාව තෝරා කණ්ඩායම සමඟ එන්න.',
    sportsIntro2: 'අපි ක්‍රීඩාංගණයේදී හමුවෙමු.',
    cricketTitle: 'සොෆ්ට් බෝල් ක්‍රිකට්',
    cricketDesc: 'ඔබේ ඊළඟ සොෆ්ට් බෝල් ක්‍රිකට් සැසිය වෙන් කරන්න',
    futsalTitle: 'ෆුට්බෝල් / ෆුට්සාල්',
    futsalDesc: 'ගෘහස්ථ පාපන්දු — ළඟදීම පැමිණේ',
    comingSoon: 'ළඟදීම',
    arenaEyebrow: 'ක්‍රීඩාංගණය',
    arenaTitle1: 'ක්‍රීඩාංගණය',
    arenaTitle2: 'සොයාගන්න.',
    arenaDesc: 'NSBM අසල පිටිපන, හෝමාගම Strikz Club පුවරුව සොයන්න. ගෘහස්ථ සොෆ්ට් බෝල් ක්‍රිකට් සඳහා දිවා රාත්‍රී විවෘතයි.',
    playingHours: 'විවෘත වේලාවන්',
    playingHoursVal: 'දිනපතා පැය 24',
    location: 'ස්ථානය',
    locationVal: 'පිටිපන, හෝමාගම',
    getDirections: 'මාර්ග සිතියම',
    faqEyebrow: 'වෙන්කිරීමේ උදව්',
    faqTitle1: 'නිතර අසන ',
    faqTitle2: 'ප්‍රශ්න.',
    faqQ1: 'Strikz Club පිහිටා ඇත්තේ කොහේද?',
    faqA1: 'Strikz Club පිටිපන, හෝමාගම, NSBM අසල පිහිටා ඇත. ක්‍රීඩාංගණ කොටසේ මාර්ග සිතියම භාවිතා කරන්න.',
    faqQ2: 'රාත්‍රී කාලයේ ක්‍රීඩා කළ හැකිද?',
    faqA2: 'ඔව්. සතියේ දිනවල පැය 1 හෝ ඊට වැඩි වේලාවන් තෝරාගත හැක. සති අන්ත රාත්‍රී සැසි පැය 2 බැගින් (5–7 PM, 7–9 PM, 9–11 PM, 11 PM–1 AM) වෙන් කළ හැක.',
    faqQ3: 'සොෆ්ට් බෝල් ක්‍රිකට් හෝ ෆුට්සාල් වෙන් කරන්නේ කෙසේද?',
    faqA3: 'සොෆ්ට් බෝල් ක්‍රිකට් සඳහා වෙන්කිරීමේ පිටුවෙන් වේලාව තෝරා අත්තිකාරම් හෝ සම්පූර්ණ ගෙවීම කර තහවුරු කරන්න. ෆුට්බෝල් / ෆුට්සාල් ළඟදීම එක්වේ.',
    faqQ4: 'මගේ වෙන්කිරීම තහවුරු වන්නේ කවදාද?',
    faqA4: 'වේලාව තෝරා වෙන්කළ පසු එය තාවකාලික රඳවා ගැනීමක් පමණි. කාලය ඉකුත්වීමට පෙර ගෙවීම හෝ බැංකු රිසිට්පත උඩුගත කර තහවුරු කළ යුතුය.',
    footerTagline: 'පැය 24 ගෘහස්ථ සොෆ්ට් බෝල් ක්‍රිකට් ක්‍රීඩාංගණය',
    footerExplore: 'ගවේෂණය',
    footerBookings: 'වෙන්කිරීම්',

    eyebrowArena: 'ෆුල් ටර්ෆ් · හෝමාගම',
    bookHeading1: 'ඔබේ ඊළඟ ',
    bookHeading2: 'තරගය වෙන් කරන්න.',
    bookSubheading: 'වේලාවන් තෝරා ගෙවීම හෝ බැංකු රිසිට්පත එක් කර වෙන්කිරීම තහවුරු කරන්න.',
    tabBookSession: 'වේලාවක් වෙන් කරන්න',
    tabMyBookings: 'මගේ වෙන්කිරීම්',
    futsalComingSoon: 'ෆුට්බෝල් / ෆුට්සාල් ළඟදීම Strikz Club වෙත පැමිණේ. දැනට සොෆ්ට් බෝල් ක්‍රිකට් වෙන් කළ හැක, නැතහොත් අමතන්න:',
    arrangeTitle: 'ක්‍රීඩාංගණය සමඟ සම්බන්ධ වන්න',
    arrangeDesc: 'පවතින වේලාවන් සහ ගාස්තු දැනගැනීමට අමතන්න.',
    connectGoogle: 'Google සම්බන්ධ කරන්න',
    googleConnected: 'Google සම්බන්ධයි',
    wallet: 'මුදල් පසුම්බිය',
    signIn: 'පිවිසෙන්න',
    createAccount: 'ගිණුමක් සාදන්න',
    welcomeBack: 'නැවත සාදරයෙන් පිළිගනිමු.',
    joinGame: 'ගිණුමක් සාදන්න.',
    authIntro: 'Full Turf වෙන් කිරීමට හෝ ඔබේ වෙන්කිරීම් බැලීමට පිවිසෙන්න.',
    fullName: 'සම්පූර්ණ නම',
    emailAddress: 'ඊමේල් ලිපිනය',
    mobileNumber: 'ජංගම දුරකථන අංකය',
    mobilePlaceholder: 'උදා: 077 123 4567',
    password: 'මුරපදය',
    showPassword: 'මුරපදය පෙන්වන්න',
    hidePassword: 'මුරපදය සඟවන්න',
    passwordHint8: 'අවම වශයෙන් අක්ෂර 8ක් භාවිතා කරන්න.',
    creatingAccount: 'සම්බන්ධ වෙමින්…',
    createPlayerAccount: 'ක්‍රීඩක ගිණුම සාදන්න',
    needHelpBooking: 'වෙන්කිරීමට උදව් අවශ්‍යද?',

    liveBookingCalendar: 'සජීවී වෙන්කිරීමේ දින දර්ශනය',
    availableSingle: 'වේලාවක් තිබේ',
    availablePlural: 'වේලාවන් තිබේ',
    dayView: 'දිනය',
    weekView: 'සතිය',
    todayBtn: 'අද',
    legendAvailable: 'වෙන් කළ හැක',
    legendCall: 'අමතන්න',
    legendBooked: 'වෙන් කර ඇත',
    legendUnavailable: 'නොමැත',
    bookYourSession: 'සැසිය වෙන් කරන්න',
    yourGameYourTime: 'ඔබේ ක්‍රීඩාව, ඔබේ වේලාව',
    arenaLabel: 'ක්‍රීඩාංගණය',
    bookingDate: 'දිනය',
    startTime: 'ආරම්භක වේලාව',
    endTime: 'අවසන් වේලාව',
    weekendSlot: 'සති අන්ත රාත්‍රී වේලාව (අවම පැය 2)',
    weekendFixedNote: 'සති අන්තයේ සවස 5 සිට පැය 2 ස්ථිර වේලාවන් පමණි (5–7 PM, 7–9 PM, 9–11 PM, 11 PM–1 AM).',
    dragHint: 'ඉඟිය: මවුසය ඇදගෙන යාමෙන් පැය කිහිපයක් එකවර තෝරාගත හැක.',
    indoorGround: 'ගෘහස්ථ ක්‍රීඩාංගණය',
    sessionTotal: 'මුළු ගාස්තුව',
    availableTag: 'ලබා ගත හැක',
    callToArrange: 'විමසීමට අමතන්න',
    chooseTime: 'වේලාවක් තෝරන්න',
    continueToBooking: 'වෙන්කිරීමට යන්න',
    reserveSession: 'මෙම වේලාව වෙන් කරන්න',
    checkWithClub: 'ක්‍රීඩාංගණය අමතන්න',
    mobileRequiredBooking: 'වෙන්කිරීම තහවුරු කිරීම සඳහා ඔබගේ ජංගම දුරකථන අංකය අත්‍යවශ්‍ය වේ.',
    assuranceSignedIn: 'වෙන්කිරීමෙන් පසු ගෙවීම සිදු කර තහවුරු කරන්න',
    assuranceGuest: 'වෙන් කිරීමට Google හෝ ඊමේල් මගින් පිවිසෙන්න',
    alreadyBooked: 'දැනටමත් වෙන් කර ඇත',
    pastSession: 'අවසන් වූ වේලාව',
    callClubStatus: 'ලබා ගත හැක · අමතන්න',
    maintenanceStatus: 'නඩත්තු කටයුතු',
    contactClubStatus: 'අමතන්න',

    currentUpcoming: 'වත්මන් සහ ඉදිරි වෙන්කිරීම්',
    allYourBookings: 'ඔබගේ සියලු වෙන්කිරීම්',
    showUpcoming: 'ඉදිරි වේලාවන් පෙන්වන්න',
    includeHistory: 'පෙර වෙන්කිරීම්ද පෙන්වන්න',
    loadingBookings: 'වෙන්කිරීම් පූරණය වෙමින්…',
    noUpcoming: 'ඉදිරි වෙන්කිරීම් තවම නැත',
    noBookingsYet: 'ඔබේ ඊළඟ තරගය මෙතැනින්',
    findSession: 'වේලාවක් සොයන්න',
    viewBooking: 'විස්තර බලන්න',
    confirmBooking: 'වෙන්කිරීම තහවුරු කරන්න',
    totalLabel: 'මුළු ගාස්තුව',
    paidLabel: 'ගෙවූ මුදල',
    balanceDueLabel: 'ගෙවීමට ඇති මුදල',
    holdWarningBanner: 'මෙම වේලාව තවම තහවුරු කර නැත — තාවකාලික රඳවා ගැනීමක් පමණි. කාලය ඉකුත්වීමට පෙර ගෙවීම හෝ බැංකු රිසිට්පත උඩුගත කර වෙන්කිරීම තහවුරු කරන්න.',
    holdExpiresAt: 'රඳවා ගැනීම අවසන් වන්නේ',
    holdExpired: 'කාලය ඉකුත්වී ඇත',
    transferSlipLabel: 'බැංකු රිසිට්පත',
    slipPending: 'පරීක්ෂා කරමින් පවතී',
    slipApproved: 'අනුමතයි',
    slipRejected: 'ප්‍රතික්ෂේප විය',
    slipNotSubmitted: 'ඉදිරිපත් කර නැත',
    staffNote: 'කාර්ය මණ්ඩල සටහන',

    checkoutTitle: 'වෙන්කිරීම තහවුරු කරන්න',
    checkoutSubtitle: 'සැසිය තහවුරු කිරීම සඳහා අත්තිකාරම් හෝ සම්පූර්ණ ගෙවීම සිදු කරන්න.',
    paymentAmountChoice: 'ගෙවන මුදල',
    payAdvance: 'අත්තිකාරම් ගෙවන්න',
    payFull: 'සම්පූර්ණ මුදල ගෙවන්න',
    customAmount: 'ගෙවිය යුතු මුදල',
    payhereLabel: 'PayHere',
    payhereSub: 'Sandbox ගෙවීම්',
    bankTransferLabel: 'බැංකු තැන්පතු',
    bankTransferSub: 'රිසිට්පත උඩුගත කරන්න',
    submitSlip: 'පරීක්ෂාවට රිසිට්පත යවන්න',
    uploading: 'උඩුගත වෙමින්…',
    continuePayHere: 'PayHere වෙත යන්න',
  },
} as const;

export type I18nKey = keyof typeof strings.en;

type LanguageContextValue = {
  lang: Language;
  setLang: (next: Language) => void;
  toggleLang: () => void;
  t: (key: I18nKey) => string;
};

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => undefined,
  toggleLang: () => undefined,
  t: (key) => strings.en[key],
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'si' || saved === 'en') setLangState(saved);
    } catch { /* localStorage is optional */ }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  function setLang(next: Language) {
    setLangState(next);
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* localStorage is optional */ }
  }

  return (
    <LanguageContext.Provider value={{
      lang,
      setLang,
      toggleLang: () => setLang(lang === 'en' ? 'si' : 'en'),
      t: (key) => strings[lang][key],
    }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageToggle({ className = '' }: { className?: string }) {
  const { lang, setLang } = useLanguage();
  return (
    <div className={'lang-switch ' + className} role="group" aria-label="Language">
      <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
      <button type="button" aria-pressed={lang === 'si'} onClick={() => setLang('si')}>සිං</button>
    </div>
  );
}
