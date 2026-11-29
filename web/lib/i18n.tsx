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
    faqEyebrow: 'Booking help · Pitipana, Homagama',
    faqTitle1: 'SOFT BALL GROUND ',
    faqTitle2: 'QUESTIONS.',
    faqQ1: 'Where is Strikz Club indoor soft ball cricket ground located?',
    faqA1: 'Strikz Club is in Pitipana, Homagama—just minutes from NSBM Green University and easily reachable from High Level Road, Kottawa, and Godagama. Tap Get Directions in the arena section for exact Google Maps pin.',
    faqQ2: 'What is the hourly rate & can we confirm with an advance payment?',
    faqA2: 'Full Turf indoor soft ball sessions start around LKR 3,000 per hour (check live rates for your selected date on the calendar). Depending on club settings, you can confirm online by paying the configured advance payment or full amount via Bank Transfer slip upload or PayHere.',
    faqQ3: 'Are you open 24 hours? How do weekday & weekend night slots work?',
    faqA3: 'Yes, the covered turf is open 24 hours daily. On weekdays (Mon–Fri), you can book 1-hour minimum slots or drag across multiple hours. On weekends (Sat–Sun), daytime runs hourly (7 AM–5 PM) while evening/night sessions use fixed 2-hour minimum blocks: 5–7 PM, 7–9 PM, 9–11 PM, and 11 PM–1 AM.',
    faqQ4: 'Is it soft ball cricket only? Can we bring tape balls or tennis balls?',
    faqA4: 'Yes—Strikz Club Full Turf is specifically set up for indoor soft ball cricket (tennis ball and tape ball sessions). Hard leather cricket balls are not permitted in order to keep the turf, netting, and lighting safe for players.',
    faqQ5: 'Can NSBM students, friend squads, and office teams book multiple hours for matches?',
    faqA5: 'Definitely. On the booking calendar, click and drag across consecutive available slots to select 2, 3, or more hours in one booking for friendly matches, university club nights, or corporate tournaments.',
    faqQ6: 'When is my booking actually confirmed?',
    faqA6: 'Creating a booking places a tentative unpaid hold only. Your ground slot is locked in as confirmed only after your online advance/full payment succeeds or your uploaded bank transfer slip is verified before the hold expiry time.',
    faqQ7: 'When will Indoor Football / Futsal bookings open?',
    faqA7: 'Football / Futsal at Strikz Club Pitipana is marked Coming Soon while we finalize court readiness. Soft ball cricket slots are open 24/7 right now, or call 070 126 1966 for futsal launch updates.',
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
    faqEyebrow: 'වෙන්කිරීමේ උදව් · පිටිපන, හෝමාගම',
    faqTitle1: 'සොෆ්ට් බෝල් පිටිය ',
    faqTitle2: 'ගැන ප්‍රශ්න.',
    faqQ1: 'Strikz Club ඉන්ඩෝර් සොෆ්ට් බෝල් ක්‍රිකට් ක්‍රීඩාංගණය පිහිටා ඇත්තේ කොහේද?',
    faqA1: 'Strikz Club පිටිපන, හෝමාගම—NSBM හරිත සරසවියට ඉතා ආසන්නව පිහිටා ඇත. කොට්ටාව, හයිලෙවල් පාර සහ ගොඩගම දෙසින් පහසුවෙන් පැමිණිය හැක. නිවැරදි ස්ථානය සඳහා "මාර්ග සිතියම" ක්ලික් කරන්න.',
    faqQ2: 'පැයක ගාස්තුව කීයද? අත්තිකාරම් මුදලකින් වෙන් කළ හැකිද?',
    faqA2: 'Full Turf සොෆ්ට් බෝල් ක්‍රිකට් සැසි පැයකට රු. 3,000 සිට ආරම්භ වේ (දිනය අනුව සජීවී ගාස්තු දින දර්ශනයෙන් බලන්න). බැංකු තැන්පතු රිසිට්පතක් හෝ PayHere මගින් අත්තිකාරම් හෝ සම්පූර්ණ මුදල ගෙවා වෙන්කිරීම තහවුරු කළ හැක.',
    faqQ3: 'පැය 24ම විවෘතද? සතියේ දින සහ සති අන්ත රාත්‍රී වේලාවන් මොනවාද?',
    faqA3: 'ඔව්, දිනපතා පැය 24ම විවෘතයි. සතියේ දිනවල (සඳුදා–සිකුරාදා) අවම පැය 1ක් හෝ පැය කිහිපයක් තෝරාගත හැක. සති අන්තයේ (සෙනසුරාදා–ඉරිදා) දිවා කාලයේ පැය 1 බැගින්ද, සවස 5 සිට පැය 2 ස්ථිර රාත්‍රී කාල සීමාවන් (5–7 PM, 7–9 PM, 9–11 PM, 11 PM–1 AM) පමණක්ද වෙන් කළ හැක.',
    faqQ4: 'මෙහි ක්‍රීඩා කළ හැක්කේ සොෆ්ට් බෝල් ක්‍රිකට් පමණද? ටෙනිස් බෝල් / ටේප් බෝල් ගැසිය හැකිද?',
    faqA4: 'ඔව්, මෙම ගෘහස්ථ ටර්ෆ් ක්‍රීඩාංගණය සොෆ්ට් බෝල්, ටෙනිස් බෝල් සහ ටේප් බෝල් ක්‍රිකට් සඳහා විශේෂයෙන් සකසා ඇත. ක්‍රීඩකයින්ගේ ආරක්ෂාව සහ ටර්ෆ් පිටියේ ආරක්ෂාව සඳහා ලෙදර් බෝල් (hard ball) භාවිතයට අවසර නොමැත.',
    faqQ5: 'NSBM සිසුන්ට, මිතුරු කණ්ඩායම් සහ කාර්යාල තරග සඳහා පැය කිහිපයක් වෙන් කළ හැකිද?',
    faqA5: 'පැහැදිලිවම පුළුවන්. දින දර්ශනය මත මවුසය ඇදගෙන යාමෙන් පැය 2, 3 හෝ ඊට වැඩි වේලාවන් එකවර වෙන් කරගත හැක. කණ්ඩායම් තරග සඳහා 070 126 1966 අමතන්න.',
    faqQ6: 'මගේ වෙන්කිරීම සම්පූර්ණයෙන් තහවුරු වන්නේ කවදාද?',
    faqA6: 'වේලාව වෙන්කළ සැණින් එය තාවකාලික රඳවා ගැනීමක් පමණි. කාලය ඉකුත්වීමට පෙර අත්තිකාරම් හෝ සම්පූර්ණ ගෙවීම සිදුකර (හෝ බැංකු රිසිට්පත යවා) පමණක් ඔබේ වේලාව ස්ථිර වේ.',
    faqQ7: 'ගෘහස්ථ ෆුට්බෝල් / ෆුට්සාල් ආරම්භ වන්නේ කවදාද?',
    faqA7: 'Strikz Club පිටිපන ෆුට්බෝල් / ෆුට්සාල් පහසුකම ළඟදීම විවෘත කෙරේ. දැනට සොෆ්ට් බෝල් ක්‍රිකට් පැය 24ම වෙන් කළ හැකි අතර වැඩි විස්තර සඳහා 070 126 1966 අමතන්න.',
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
    document.documentElement.dataset.lang = lang;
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
