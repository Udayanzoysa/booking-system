'use client';

import { QueryClient, QueryClientProvider, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, Clock3, LogOut, Phone, User, UserCircle2, X, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { io } from 'socket.io-client';
import { api, ApiError, apiOrigin, json } from '../../lib/api';
import { branchMidnight, civilDay, shiftDay } from '../../lib/dates';
import { bookingSlotsByIds, contiguousBookingSlots } from '../../lib/booking-range';
import { LanguageToggle, useLanguage } from '../../lib/i18n';
import { BookingDialog, bookingState, formatBookingMoney, type Booking, type BookingActions, type BookingDialogMode } from '../BookingDialog';
import type { CalendarLane, CalendarSlot } from '../Calendar';
import { InvoiceDialog } from '../Invoices';
import { CustomerCalendar } from './CustomerCalendar';
import { CustomerCheckout } from './CustomerCheckout';
import { GoogleSignIn } from './GoogleSignIn';
import { CustomerBookingPanel } from './CustomerBookingPanel';
import { CustomerProfilePanel } from './CustomerProfilePanel';
import {
  CustomerAuthSkeleton,
  CustomerBookingsSkeleton,
  CustomerCalendarSkeleton,
  CustomerProfileSkeleton,
} from './CustomerSkeletons';

type PortalProps = { initialSport?: string; initialNow?: number; tenantSlug: string; branchId?: string };
type Session = { token: string; name: string; tenantSlug: string };
type Principal = { userId: string; tenantId: string; permissions: string[]; expiresAt: number; displayName: string; tenantSlug: string };
type SessionResponse = { session: Session; principal: Principal };
type Customer = { id: string; name: string; email?: string | null; phone?: string | null; walletBalance: string; userId: string; googleLinked?: boolean; hasPassword?: boolean };
type Branch = { id: string; code: string; name: string; timeZone: string; lanes?: CalendarLane[] };
type PublicArena = { name: string; currency: string; contactPhone: string; branches: Branch[] };
type Availability = { branchId: string; timeZone: string; currency: string; lanes: CalendarLane[]; slots: CalendarSlot[] };
type PlayerBooking = Booking & { latestBankTransferSlip?: { id: string; status: 'PENDING' | 'APPROVED' | 'REJECTED'; reviewNote?: string | null; amount: string; createdAt: string } | null };
type BookingPage = { bookings: PlayerBooking[]; nextCursor: string | null };
const timeFormat = (value: string, timeZone: string) => new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(new Date(value));
const dateFormat = (value: string, timeZone: string) => new Intl.DateTimeFormat('en-GB', { timeZone, dateStyle: 'medium' }).format(new Date(value));
function phoneLink(phone: string) {
  const digits = phone.replace(/[^\d+]/g, '');
  return 'tel:' + (digits.startsWith('0') ? '+94' + digits.slice(1) : digits || '+94701261966');
}
async function requestSession(options?: RequestInit): Promise<SessionResponse | null> {
  const headers = new Headers(options?.headers);
  if (options?.body) headers.set('Content-Type', 'application/json');
  const response = await fetch('/api/session?scope=customer', { ...options, headers, cache: 'no-store', credentials: 'same-origin' });
  if (response.status === 401 && (!options?.method || options.method === 'GET')) return null;
  if (!response.ok) {
    const data: { message?: string | string[] } | null = await response.json().catch(() => null);
    throw new ApiError(response.status, [data?.message ?? 'Could not connect to your account.'].flat().join(' · '));
  }
  return response.status === 204 ? null : response.json() as Promise<SessionResponse>;
}
export default function CustomerPortal({ initialSport = 'cricket', initialNow = Date.now(), tenantSlug, branchId }: PortalProps) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 15_000 } } }));
  return <QueryClientProvider client={client}><CustomerWorkspace sport={initialSport} initialNow={initialNow} customerTenant={tenantSlug} customerBranch={branchId}/></QueryClientProvider>;
}
function CustomerWorkspace({ sport, initialNow, customerTenant, customerBranch }: { sport: string; initialNow: number; customerTenant: string; customerBranch?: string }) {
  const { t } = useLanguage();
  const cache = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [signUp, setSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authPending, setAuthPending] = useState(false);
  const [authError, setAuthError] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [mobileSaving, setMobileSaving] = useState(false);
  const [mobileError, setMobileError] = useState('');
  const [googleLinkOpen, setGoogleLinkOpen] = useState(false);
  const [googleNotice, setGoogleNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [date, setDate] = useState('');
  const [chosenSlotId, setChosenSlotId] = useState('');
  const [chosenEndSlotId, setChosenEndSlotId] = useState('');
  const [tab, setTab] = useState<'slots' | 'bookings' | 'profile'>('slots');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [selection, setSelection] = useState<BookingDialogMode | null>(null);
  const [pendingSlotIds, setPendingSlotIds] = useState<string[] | null>(null);
  const [inquiry, setInquiry] = useState<CalendarSlot | null>(null);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<Booking | null>(null);
  const [paymentReturn, setPaymentReturn] = useState('');
  const [now, setNow] = useState(initialNow);
  const token = session?.tenantSlug === customerTenant ? session.token : null;
  const differentArena = Boolean(session && session.tenantSlug !== customerTenant);
  const futsal = ['futsal', 'football'].includes(sport.toLowerCase());
  useEffect(() => {
    const controller = new AbortController();
    try { sessionStorage.removeItem('strikz-customer-session:' + customerTenant); } catch { /* Remove legacy browser token. */ }
    void requestSession({ signal: controller.signal }).then(result => { if (!controller.signal.aborted) setSession(result?.session ?? null); })
      .catch((reason: unknown) => { if (!controller.signal.aborted) setAuthError(reason instanceof Error ? reason.message : 'Could not restore your account.'); })
      .finally(() => { if (!controller.signal.aborted) setSessionReady(true); });
    return () => controller.abort();
  }, [customerTenant]);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    if (!profileMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) setProfileMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setProfileMenuOpen(false); };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('mousedown', onPointerDown); document.removeEventListener('keydown', onKeyDown); };
  }, [profileMenuOpen]);
  useEffect(() => {
    const payment = new URLSearchParams(window.location.search).get('payment');
    if (payment === 'return' || payment === 'cancel') {
      setPaymentReturn(payment === 'cancel' ? 'Checkout was cancelled. Check your booking for its current payment status.' : 'Welcome back. Your payment status updates after PayHere sends a verified notification.');
      setTab('bookings');
    }
  }, []);
  const principal = useQuery({ queryKey: ['customer', token, 'principal'], queryFn: ({ signal }) => api<Principal>('/auth/me', token, { signal }), enabled: Boolean(token), refetchInterval: 30_000 });
  const profile = useQuery({ queryKey: ['customer', token, 'profile'], queryFn: ({ signal }) => api<Customer>('/customers/me', token, { signal }), enabled: Boolean(principal.data) });
  const signedIn = Boolean(token && principal.data && profile.data);
  const paymentOptions = useQuery({
    queryKey: ['customer', token, 'payment-options'],
    queryFn: ({ signal }) => api<{ payhere: { enabled: boolean; sandbox: true }; bankTransfer: { enabled: boolean }; advancePayment?: { enabled: boolean; type: 'PERCENT' | 'FIXED'; value: string } }>('/payments/options', token, { signal }),
    enabled: signedIn,
  });
  const arena = useQuery({ queryKey: ['public-customer', customerTenant, 'arena'], queryFn: ({ signal }) => api<PublicArena>('/public/tenants/' + encodeURIComponent(customerTenant), null, { signal }), enabled: Boolean(customerTenant), refetchInterval: 30_000 });
  const branches = (arena.data?.branches ?? []).filter(item => !customerBranch || item.id === customerBranch);
  const branch = branches.find(item => item.id === selectedBranch) ?? branches[0];
  const timeZone = branch?.timeZone ?? 'Asia/Colombo';
  const today = civilDay(new Date(now), timeZone);
  const selectedDate = date || today;
  const query = new URLSearchParams({ startsAt: branchMidnight(selectedDate, timeZone), endsAt: branchMidnight(shiftDay(selectedDate, 7), timeZone) });
  const availability = useQuery({ queryKey: ['public-customer', customerTenant, 'availability', branch?.id, selectedDate, timeZone], queryFn: ({ signal }) => api<Availability>('/public/tenants/' + encodeURIComponent(customerTenant) + '/branches/' + branch!.id + '/availability?' + query, null, { signal }), enabled: Boolean(branch), refetchInterval: 30_000 });
  const reservations = useInfiniteQuery({ queryKey: ['customer', token, 'bookings'], initialPageParam: '', queryFn: ({ pageParam, signal }) => api<BookingPage>('/bookings?limit=30' + (pageParam ? '&cursor=' + encodeURIComponent(pageParam) : ''), token, { signal }), getNextPageParam: page => page.nextCursor ?? undefined, enabled: signedIn, refetchInterval: paymentReturn ? 5_000 : 30_000 });
  const lanes = availability.data?.lanes ?? branch?.lanes ?? [];
  const arenaGroundNames = lanes.map(item => item.name).filter(Boolean);
  const arenaGroundsSummary = arenaGroundNames.join(' · ');
  const dialogSlots = (availability.data?.slots ?? []).filter(slot => Date.parse(slot.startsAt) > now).map(slot => ({ ...slot, staffed: false }));
  const daySlots = dialogSlots.filter(slot => civilDay(new Date(slot.startsAt), timeZone) === selectedDate).sort((a,b) => a.startsAt.localeCompare(b.startsAt));
  const chosenSlot = chosenSlotId ? dialogSlots.find(slot => slot.id === chosenSlotId)
    : daySlots.find(slot => slot.status === 'AVAILABLE') ?? daySlots.find(slot => ['HELD','RESERVED'].includes(slot.status));
  const selectedSlotLaneName = chosenSlot ? lanes.find(item => item.id === chosenSlot.laneId)?.name : undefined;
  const primaryGroundName = selectedSlotLaneName ?? arenaGroundNames[0] ?? '';
  const endSlots = chosenSlot ? contiguousBookingSlots(dialogSlots, chosenSlot.id, timeZone, now) : [];
  const endIndex = chosenEndSlotId ? endSlots.findIndex(slot => slot.id === chosenEndSlotId) : 0;
  const chosenSlots = endIndex < 0 ? [] : endSlots.slice(0, endIndex + 1);
  const selectedEndSlotId = chosenSlots[chosenSlots.length - 1]?.id ?? '';
  const currency = availability.data?.currency ?? arena.data?.currency ?? 'LKR';
  const contactPhone = arena.data?.contactPhone || '070 126 1966';
  const contactHref = phoneLink(contactPhone);
  const permissions = principal.data?.permissions ?? [];
  const bookings = reservations.data?.pages.flatMap(page => page.bookings).filter(booking => booking.customerId === profile.data?.id) ?? [];
  function findOwnPendingBooking(slot: CalendarSlot) {
    return bookings.find((booking) =>
      (booking.status === 'HELD' || booking.status === 'CONFIRMED') && Number(booking.balanceDue) > 0 && (
        booking.slotId === slot.id
        || booking.slot?.id === slot.id
        || (booking.slot && booking.slot.laneId === slot.laneId
          && Date.parse(slot.startsAt) >= Date.parse(booking.slot.startsAt)
          && Date.parse(slot.endsAt) <= Date.parse(booking.slot.endsAt))
      )
    );
  }
  const ownSlotStates: Record<string, 'hold' | 'review' | 'deposit'> = {};
  if (signedIn) {
    for (const slot of dialogSlots) {
      if (!['HELD', 'RESERVED'].includes(slot.status)) continue;
      const ownBooking = findOwnPendingBooking(slot);
      if (!ownBooking) continue;
      ownSlotStates[slot.id] = ownBooking.latestBankTransferSlip?.status === 'PENDING'
        ? 'review'
        : (ownBooking.status === 'CONFIRMED' || Number(ownBooking.amountPaid) > 0)
          ? 'deposit'
          : 'hold';
    }
  }
  const ownPendingSlotIds = Object.keys(ownSlotStates);
  const visibleBookings = bookings.filter(booking => showHistory || Boolean(booking.slot && Date.parse(booking.slot.endsAt) > now && ['HELD', 'CONFIRMED'].includes(booking.status))).sort((a,b) => (a.slot?.startsAt ?? '').localeCompare(b.slot?.startsAt ?? ''));
  const hasProfileError = profile.error instanceof ApiError && profile.error.status === 404;
  const expired = principal.error instanceof ApiError && principal.error.status === 401 || Boolean(principal.data && principal.data.expiresAt <= now);
  function refresh() { void cache.invalidateQueries({ queryKey: ['customer', token] }); void cache.invalidateQueries({ queryKey: ['public-customer', customerTenant] }); }
  async function clearSession(message = '') {
    setAuthPending(true);
    try {
      await requestSession({ method: 'DELETE' });
      setSession(null); setSelection(null); setInvoiceId(null); setCheckout(null); setGoogleLinkOpen(false); setGoogleNotice(''); setAuthError(message); setActionError(''); setTab('slots');
      cache.clear();
    } catch (reason) { setActionError(reason instanceof Error ? reason.message : 'Could not sign out.'); }
    finally { setAuthPending(false); }
  }
  useEffect(() => { if (expired) void clearSession('Your session has expired. Sign in to continue.'); }, [expired]);
  useEffect(() => {
    if (!customerTenant || !arena.data) return;
    const socket = io(apiOrigin + '/availability', { auth: signedIn && token ? { token } : { tenantSlug: customerTenant }, reconnectionAttempts: 3 });
    socket.on('availability.changed', refresh);
    return () => { socket.removeAllListeners(); socket.disconnect(); };
  }, [signedIn, token, cache, customerTenant, Boolean(arena.data)]);
  useEffect(() => {
    if (!signedIn) return;
    setAuthOpen(false);
    if (!pendingSlotIds || !profile.data?.phone) return;
    let cancelled = false;
    void availability.refetch().then(result => {
      if (cancelled) return;
      const selected = bookingSlotsByIds(result.data?.slots ?? [], pendingSlotIds, timeZone, Date.now());
      if (result.error) setActionError('Could not check your selected times. Refresh the calendar and try again.');
      else if (selected.length) setSelection({ kind: 'new', slotIds: selected.map(slot => slot.id) });
      else setActionError('One of your selected times is no longer available. Choose a new start and end time.');
      setPendingSlotIds(null);
    });
    return () => { cancelled = true; };
  }, [signedIn, pendingSlotIds, timeZone, availability.refetch]);
  function acceptSession(result: SessionResponse) {
    cache.clear(); setSelection(null); setInvoiceId(null); setCheckout(null); setAuthError(''); setActionError(''); setMobileError(''); setMobileInput(''); setSession(result.session);
  }
  async function saveMandatoryMobile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = mobileInput.trim();
    if (!trimmed) { setMobileError(t('mobileRequiredBooking')); return; }
    setMobileSaving(true);
    setMobileError('');
    try {
      await api<Customer>('/customers/me', token, json('PATCH', { phone: trimmed }));
      await profile.refetch();
      refresh();
    } catch (reason) {
      setMobileError(reason instanceof Error ? reason.message : 'Enter a valid mobile number (e.g. 077 123 4567).');
    } finally {
      setMobileSaving(false);
    }
  }
  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setAuthPending(true); setAuthError('');
    const fields = new FormData(event.currentTarget);
    try {
      const result = await requestSession(json('POST', { action: signUp ? 'register' : 'login', tenantSlug: customerTenant, email: String(fields.get('email')).trim(), password: String(fields.get('password')), ...(signUp ? { displayName: String(fields.get('displayName')).trim(), ...(fields.get('phone') ? { phone: String(fields.get('phone')).trim() } : {}) } : {}) }));
      if (!result) throw new Error('Could not open your player account.');
      acceptSession(result);
    } catch (reason) { setAuthError(reason instanceof Error ? reason.message : 'Could not sign in.'); }
    finally { setAuthPending(false); }
  }
  async function saveBooking(path: string, body: unknown) { const result = await api<Booking>(path, token, json('POST', body)); refresh(); return result; }
  const actions: BookingActions = {
    create: payload => saveBooking('/bookings', payload),
    cancel: (id, payload) => saveBooking('/bookings/' + id + '/cancel', payload),
    reschedule: (id, payload) => saveBooking('/bookings/' + id + '/reschedule', payload),
    async payment(id, kind, payload) {
      if (kind !== 'wallet-collections') throw new Error('Choose wallet payment for this booking.');
      await api('/payments/' + id + '/wallet-collections', token, json('POST', payload)); refresh(); return api<Booking>('/bookings/' + id, token);
    },
  };
  async function openBooking(id: string) {
    setActionError('');
    try { setSelection({ kind: 'detail', booking: await api<Booking>('/bookings/' + id, token) }); }
    catch (reason) { setActionError(reason instanceof Error ? reason.message : 'Could not open your booking.'); }
  }
  function selectSlot(slot: CalendarSlot) {
    if (['HELD','RESERVED'].includes(slot.status)) {
      const ownBooking = signedIn ? findOwnPendingBooking(slot) : undefined;
      if (ownBooking) { setCheckout(ownBooking); return; }
      window.location.href = contactHref;
      return;
    }
    const selected = bookingSlotsByIds(dialogSlots, chosenSlots.map(item => item.id), timeZone, Date.now());
    if (slot.status !== 'AVAILABLE' || !selected.length) return;
    const slotIds = selected.map(item => item.id);
    setActionError('');
    if (!signedIn) { setPendingSlotIds(slotIds); setAuthOpen(true); return; }
    setSelection({ kind: 'new', slotIds });
  }
  function myBookings() { setTab('bookings'); if (!signedIn) setAuthOpen(true); }
  function changeDate(next: string) { setDate(next); setChosenSlotId(''); setChosenEndSlotId(''); }
  function changeStart(id: string) { setChosenSlotId(id); setChosenEndSlotId(''); }
  function changeEnd(id: string) { if (chosenSlot) setChosenSlotId(chosenSlot.id); setChosenEndSlotId(id); }
  function rangeSelect(startId: string, endId: string) { setChosenSlotId(startId); setChosenEndSlotId(endId); }
  const dataError = arena.error ?? availability.error ?? (signedIn ? reservations.error : null);
  const accountError = principal.error ?? profile.error;
  const accountLoading = !sessionReady || (Boolean(token) && !signedIn && !accountError && !expired);
  const authContent = <section className="cp-auth-card" aria-labelledby="customer-auth-title">
    <div className="cp-auth-tabs"><button type="button" className={!signUp ? 'active' : ''} onClick={() => { setSignUp(false); setAuthError(''); }}>{t('signIn')}</button><button type="button" className={signUp ? 'active' : ''} onClick={() => { setSignUp(true); setAuthError(''); }}>{t('createAccount')}</button></div>
    <h2 id="customer-auth-title">{signUp ? t('joinGame') : t('welcomeBack')}</h2><p className="cp-auth-intro">{arenaGroundsSummary ? t('authIntro').replace('{ground}', arenaGroundsSummary) : t('authIntroFallback')}</p>
    {accountLoading || authPending ? <CustomerAuthSkeleton label={authPending ? t('creatingAccount') : 'Opening your player account…'}/> : differentArena || hasProfileError ? <div className="cp-auth-account"><p>Your current customer login is not a player account for this arena. Use a Strikz Club player account to book.</p><button type="button" className="cp-secondary" disabled={authPending} onClick={() => void clearSession()}>Use another account</button></div> : <>
    <GoogleSignIn tenantSlug={customerTenant} disabled={authPending} onPendingChange={setAuthPending} onSuccess={acceptSession}/>
    <div className="cp-auth-divider"><span>or use your email</span></div>
    <form onSubmit={authenticate}>
      {signUp && <label>{t('fullName')}<input required name="displayName" maxLength={120} autoComplete="name"/></label>}
      <label>{t('emailAddress')}<input required name="email" type="email" maxLength={254} autoComplete="email"/></label>
      {signUp && <label>{t('mobileNumber')}<input required name="phone" type="tel" autoComplete="tel" maxLength={24} placeholder={t('mobilePlaceholder')}/></label>}
      <label>{t('password')}
        <span className="pw-input-wrap">
          <input required name="password" type={showPassword ? 'text' : 'password'} minLength={signUp ? 8 : 1} maxLength={128} autoComplete={signUp ? 'new-password' : 'current-password'}/>
          <button type="button" className="pw-eye-btn" aria-label={showPassword ? t('hidePassword') : t('showPassword')} onClick={() => setShowPassword(current => !current)}>
            {showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}
          </button>
        </span>
      </label>
      {signUp && <p className="cp-form-note">{t('passwordHint8')}</p>}
      {(authError || accountError) && <p className="cp-error" role="alert">{authError || accountError?.message}</p>}
      <button className="cp-primary" disabled={authPending}>{authPending ? t('creatingAccount') : signUp ? t('createPlayerAccount') : t('signIn')}<ArrowRight size={16}/></button>
    </form></>}
    <p className="cp-help">{t('needHelpBooking')} <a href={contactHref}>{t('callClub')} {contactPhone}</a></p>
  </section>;
  return <div className="customer-portal cp-customer-booking">
    <header className="cp-header">
      <Link href="/" className="cp-wordmark" aria-label="Strikz Club home"><i aria-hidden="true"><b/><b/><b/></i>STRIKZ <span>CLUB</span></Link>
      <nav aria-label="Booking navigation">
        <LanguageToggle className="is-dark"/>
        <Link href="/"><ArrowLeft size={15}/> {t('backToClub')}</Link>
        {accountLoading ? (
          <span className="cp-skeleton cp-skeleton-nav-account" role="status" aria-label="Checking player session"/>
        ) : session ? (
          <div className="cp-profile-menu-wrap" ref={profileMenuRef}>
            <button type="button" className="cp-profile-trigger" aria-expanded={profileMenuOpen} aria-haspopup="menu" onClick={() => setProfileMenuOpen((open) => !open)}>
              <UserCircle2 size={17}/>
              <span>{profile.data?.name ?? session.name}</span>
              <ChevronDown size={14}/>
            </button>
            {profileMenuOpen && (
              <div className="cp-profile-menu" role="menu">
                <div className="cp-profile-menu-head">
                  <strong>{profile.data?.name ?? session.name}</strong>
                  {profile.data?.email && <span>{profile.data.email}</span>}
                </div>
                <button type="button" role="menuitem" onClick={() => { myBookings(); setProfileMenuOpen(false); }}>
                  <CalendarDays size={15}/> {t('tabMyBookings')}
                </button>
                <button type="button" role="menuitem" onClick={() => { setTab('profile'); setProfileMenuOpen(false); }}>
                  <User size={15}/> {t('tabMyProfile')}
                </button>
                {signedIn && (profile.data?.googleLinked ? (
                  <div className="cp-profile-menu-google"><Check size={14}/> {t('googleConnected')}</div>
                ) : (
                  <button type="button" role="menuitem" onClick={() => { setGoogleNotice(''); setGoogleLinkOpen(true); setProfileMenuOpen(false); }}>
                    <Check size={15}/> {t('connectGoogle')}
                  </button>
                ))}
                <hr/>
                <button type="button" role="menuitem" className="is-danger" disabled={authPending} onClick={() => { setProfileMenuOpen(false); void clearSession(); }}>
                  <LogOut size={15}/> {t('signOut')}
                </button>
              </div>
            )}
          </div>
        ) : (
          <button type="button" className="cp-player-sign-in" onClick={() => setAuthOpen(true)}>{t('playerSignIn')} <ArrowRight size={15}/></button>
        )}
      </nav>
    </header>
    <main className="cp-main">
      <div className="cp-page-top">
        <div className="cp-heading">
          {arena.isPending && !arena.data ? (
            <p className="cp-eyebrow cp-eyebrow-loading" aria-hidden="true"><span className="cp-skeleton cp-skeleton-eyebrow"/></p>
          ) : (
            <p className="cp-eyebrow">
              {arenaGroundsSummary
                ? `${arenaGroundsSummary.toUpperCase()} · ${(branch?.name ?? arena.data?.name ?? '').toUpperCase()}`
                : (branch?.name ?? arena.data?.name ?? t('eyebrowArena')).toUpperCase()}
            </p>
          )}
          <h1>{t('bookHeading1')}<em>{t('bookHeading2')}</em></h1><p>{t('bookSubheading')}</p>
        </div>
        <div className="cp-workspace-tabs" role="group" aria-label="Booking pages">
          <button type="button" className={tab === 'slots' ? 'active' : ''} onClick={() => setTab('slots')}>{t('tabBookSession')}</button>
          <button type="button" className={tab === 'bookings' ? 'active' : ''} onClick={myBookings}>{t('tabMyBookings')}</button>
          {(signedIn || accountLoading && Boolean(token)) && <button type="button" className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}>{t('tabMyProfile')}</button>}
        </div>
      </div>
      {!customerTenant ? <section className="cp-state-card"><Phone size={25}/><h2>{t('arrangeTitle')}</h2><p>{t('arrangeDesc')}</p><a href={contactHref} className="cp-primary">{contactPhone}</a></section> : <>
        {googleNotice && <p className="cp-google-success" role="status"><Check size={15}/>{googleNotice}</p>}
        {futsal && <p className="cp-sport-note">{t('futsalComingSoon')} <a href={contactHref}>{contactPhone}</a>.</p>}
        {paymentReturn && <div className="cp-payment-return" role="status"><Clock3 size={18}/><span>{paymentReturn}</span><button type="button" onClick={() => setPaymentReturn('')}>Dismiss</button></div>}
        {(dataError || actionError) && <div className="cp-error" role="alert"><span>{actionError || dataError?.message}</span><button type="button" onClick={() => { setActionError(''); refresh(); }}>Retry</button></div>}
        {tab === 'slots' ? <div className="cp-booking-layout">
          <div className="cp-calendar-pane">{arena.isPending || availability.isFetching && !availability.data ? <CustomerCalendarSkeleton/> : !branch ? <section className="cp-state-card"><CalendarDays size={26}/><h2>Sessions are being prepared</h2><p>Contact the club to arrange your booking.</p><a href={contactHref} className="cp-primary">Call the club</a></section> : <CustomerCalendar date={selectedDate} today={today} now={now} timeZone={timeZone} currency={currency} lanes={lanes} slots={availability.data?.slots ?? []} selectedSlotId={chosenSlot?.id} selectedSlotIds={chosenSlots.length ? chosenSlots.map(slot => slot.id) : chosenSlot ? [chosenSlot.id] : []} ownSlotIds={ownPendingSlotIds} ownSlotStates={ownSlotStates} loading={availability.isFetching} onDateChange={changeDate} onRefresh={refresh} onSlotSelect={slot => changeStart(slot.id)} onRangeSelect={rangeSelect}/>}</div>
          <CustomerBookingPanel branches={branches} branchId={branch?.id ?? ''} lanes={lanes} date={selectedDate} today={today} now={now} timeZone={timeZone} currency={currency} slots={availability.data?.slots ?? []} selectedSlot={chosenSlot} selectedSlots={chosenSlots} endSlots={endSlots} selectedEndSlotId={selectedEndSlotId} signedIn={signedIn} ownSlotIds={ownPendingSlotIds} ownSlotStates={ownSlotStates} loading={arena.isPending || availability.isFetching && !availability.data} contactPhone={contactPhone} contactHref={contactHref} onBranchChange={id => { setSelectedBranch(id); setDate(''); changeStart(''); }} onDateChange={changeDate} onSlotChange={changeStart} onEndSlotChange={changeEnd} onContinue={selectSlot}/>
        </div> : accountLoading ? (
          tab === 'profile' ? <CustomerProfileSkeleton/> : <CustomerBookingsSkeleton/>
        ) : !signedIn ? <section className="cp-state-card"><CalendarDays size={27}/><h2>Your sessions, all in one place</h2><p>Sign in to see payment balances and transfer slip updates.</p><button className="cp-primary" onClick={() => setAuthOpen(true)}>{t('playerSignIn')}<ArrowRight size={16}/></button></section> : tab === 'profile' ? (
          <CustomerProfilePanel token={token!} profile={profile.data!} timeZone={timeZone} groundFallback={primaryGroundName || t('indoorGround')} onProfileUpdated={refresh} onOpenGoogleLink={() => { setGoogleNotice(''); setGoogleLinkOpen(true); }}/>
        ) : <section className="cp-bookings" aria-label="Your bookings">
          <div className="cp-booking-list-heading"><h2>{showHistory ? t('allYourBookings') : t('currentUpcoming')}</h2><button type="button" className="cp-text-link" onClick={() => setShowHistory(!showHistory)}>{showHistory ? t('showUpcoming') : t('includeHistory')}</button></div>
          {reservations.isPending && <CustomerBookingsSkeleton/>}
          {!reservations.isPending && !visibleBookings.length && <div className="cp-state-card"><CalendarDays size={26}/><h2>{showHistory ? t('noBookingsYet') : t('noUpcoming')}</h2><p>{t('chooseAvailablePrefix')} {arenaGroundsSummary || t('indoorGround')} {t('chooseAvailableSuffix')}</p><button className="cp-primary" onClick={() => setTab('slots')}>{t('findSession')}<ArrowRight size={16}/></button></div>}
          {visibleBookings.map(booking => <PlayerBookingCard key={booking.id} booking={booking} now={now} timeZone={timeZone} groundFallback={primaryGroundName || t('indoorGround')} contactPhone={contactPhone} customerName={profile.data?.name} customerPhone={profile.data?.phone} onOpen={() => void openBooking(booking.id)} onPay={() => setCheckout(booking)}/>)}
          {reservations.hasNextPage && <button className="cp-secondary" disabled={reservations.isFetchingNextPage} onClick={() => void reservations.fetchNextPage()}>{reservations.isFetchingNextPage ? 'Loading…' : 'Load more bookings'}</button>}
        </section>}
      </>}
    </main>
    {authOpen && !signedIn && <PortalModal title="Player account" onClose={() => { if (!authPending) { setAuthOpen(false); setPendingSlotIds(null); } }}>{authContent}</PortalModal>}
    {signedIn && !profile.isPending && !profile.data?.phone && (
      <PortalModal title={t('completeProfileTitle')} lockClose onClose={() => undefined}>
        <section className="cp-auth-card" aria-labelledby="mandatory-mobile-title">
          <p className="cp-auth-intro" id="mandatory-mobile-title" style={{ marginTop: 0 }}>{t('completeProfileDesc')}</p>
          <form onSubmit={(event) => { void saveMandatoryMobile(event); }}>
            <label>{t('fullName')}<input disabled value={profile.data?.name ?? ''} readOnly/></label>
            <label>{t('mobileNumber')}<input required autoFocus type="tel" autoComplete="tel" maxLength={24} value={mobileInput} onChange={(event) => setMobileInput(event.target.value)} placeholder={t('mobilePlaceholder')}/></label>
            {mobileError && <p className="cp-error" role="alert">{mobileError}</p>}
            <button className="cp-primary" type="submit" disabled={mobileSaving}>{mobileSaving ? t('creatingAccount') : t('saveMobileContinue')}<ArrowRight size={16}/></button>
          </form>
          <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button type="button" className="cp-text-link" disabled={mobileSaving || authPending} onClick={() => void clearSession()}>{t('signOut')}</button>
            <a className="cp-text-link" href={contactHref}>{contactPhone}</a>
          </div>
        </section>
      </PortalModal>
    )}
    {googleLinkOpen && signedIn && <PortalModal title="Connect your Google account" onClose={() => { if (!authPending) setGoogleLinkOpen(false); }}><div className="cp-google-link-panel"><p>Connect Google so you can sign in to your player account without entering a password next time.</p><GoogleSignIn tenantSlug={customerTenant} mode="link" disabled={authPending} onPendingChange={setAuthPending} onSuccess={(result) => { setGoogleLinkOpen(false); acceptSession(result); setGoogleNotice('Google connected. You can now use Continue with Google to sign in.'); }}/></div></PortalModal>}
    {inquiry && <PortalModal title="Arrange this session with the club" onClose={() => setInquiry(null)}><div className="cp-inquiry"><span className="cp-inquiry-badge">{t('callClubStatus')}</span><h3>{(lanes.find(item => item.id === inquiry.laneId)?.name ?? primaryGroundName) || t('indoorGround')} · {t('indoorGround')}</h3><p>{dateFormat(inquiry.startsAt, timeZone)} · {timeFormat(inquiry.startsAt, timeZone)}–{timeFormat(inquiry.endsAt, timeZone)}</p>{inquiry.price && <strong>{formatBookingMoney(inquiry.price, currency)}</strong>}<p>This session has a tentative or deposit reservation. The club can confirm availability and help arrange your booking.</p><a href={contactHref} className="cp-primary"><Phone size={18}/>{t('callClub')} {contactPhone}</a></div></PortalModal>}
    {selection && signedIn && <BookingDialog mode={selection} slots={dialogSlots} lanes={lanes} timezone={timeZone} currency={currency} staff={false} permissions={permissions} currentUser={{ id: principal.data!.userId, name: profile.data!.name }} needsPhone={!profile.data?.phone} advancePayment={paymentOptions.data?.advancePayment} clubPhone={contactPhone} customerPhoneNumber={profile.data?.phone} actions={actions} token={token} onViewInvoice={setInvoiceId} onCheckout={booking => { setSelection(null); setCheckout(booking); }} onClose={() => setSelection(null)}/>}
    {checkout && signedIn && token && <CustomerCheckout key={checkout.id} booking={checkout} token={token} timeZone={timeZone} groundFallback={primaryGroundName || t('indoorGround')} contactPhone={contactPhone} customerName={profile.data?.name} customerPhone={profile.data?.phone} onClose={() => { setCheckout(null); refresh(); }} onChanged={refresh}/>}
    {invoiceId && <InvoiceDialog invoiceId={invoiceId} token={token} permissions={[]} onClose={() => setInvoiceId(null)} onChanged={refresh}/>}
  </div>;
}
function PlayerBookingCard({ booking, timeZone, now, groundFallback, onOpen, onPay }: { booking: PlayerBooking; timeZone: string; now: number; groundFallback?: string; contactPhone?: string; customerName?: string; customerPhone?: string | null; onOpen: () => void; onPay: () => void }) {
  const { t } = useLanguage();
  const zone = booking.slot?.timeZone ?? timeZone;
  const active = Boolean(booking.slot && Date.parse(booking.slot.startsAt) > now && (booking.status === 'CONFIRMED' || booking.status === 'HELD' && booking.holdExpiresAt && Date.parse(booking.holdExpiresAt) > now));
  const slip = booking.latestBankTransferSlip;
  const state = bookingState(booking);
  const due = Number(booking.balanceDue);
  const paid = Number(booking.amountPaid);
  return <article className="cp-player-booking">
    <div className="cp-player-booking-main">
      <div className="cp-player-booking-title">
        <h3>{booking.slot?.laneName || groundFallback || t('indoorGround')}</h3>
        <span className={'cp-booking-status ' + state.tone}>{state.label}</span>
        {slip && (
          <span className={'cp-slip-mini ' + slip.status.toLowerCase()}>
            {t('transferSlipLabel')}: {slip.status === 'PENDING' ? t('slipPending') : slip.status === 'APPROVED' ? t('slipApproved') : t('slipRejected')}
          </span>
        )}
      </div>
      <div className="cp-player-booking-meta">
        <span>{booking.slot ? dateFormat(booking.slot.startsAt, zone) + ' · ' + timeFormat(booking.slot.startsAt, zone) + '–' + timeFormat(booking.slot.endsAt, zone) : '#' + booking.id.slice(0, 8).toUpperCase()}</span>
        <span>·</span>
        <span>{t('totalLabel')}: <strong>{formatBookingMoney(booking.totalAmount, booking.currency)}</strong></span>
        <span>·</span>
        <span>{t('paidLabel')}: <strong>{formatBookingMoney(paid, booking.currency)}</strong></span>
        {due > 0 && booking.paymentStatus !== 'FULLY_PAID' && <>
          <span>·</span>
          <span className="cp-due-inline">{t('balanceDueLabel')}: <strong>{formatBookingMoney(due, booking.currency)}</strong></span>
        </>}
        {booking.status === 'HELD' && booking.holdExpiresAt && <>
          <span>·</span>
          <span className="cp-hold-inline"><Clock3 size={12}/> {Date.parse(booking.holdExpiresAt) > now ? t('holdExpiresAt') : t('holdExpired')} {timeFormat(booking.holdExpiresAt, zone)}</span>
        </>}
      </div>
    </div>
    <div className="cp-player-booking-actions">
      <button type="button" className="cp-secondary" onClick={onOpen}>{t('moreDetails')}</button>
      {active && due > 0 && (
        <button type="button" className="cp-primary" onClick={onPay}>
          {slip?.status === 'PENDING' ? t('viewSlipStatus') : (booking.status === 'CONFIRMED' || paid > 0) ? t('payBalance') : t('confirmBooking')}<ArrowRight size={14}/>
        </button>
      )}
    </div>
  </article>;
}
function PortalModal({ title, lockClose = false, onClose, children }: { title: string; lockClose?: boolean; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null); const titleId = useId();
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close(); }, []);
  return <dialog ref={dialog} className="cp-portal-modal" aria-labelledby={titleId} onCancel={event => { event.preventDefault(); if (!lockClose) onClose(); }}><header><h2 id={titleId}>{title}</h2>{!lockClose && <button type="button" aria-label="Close" onClick={onClose}><X size={20}/></button>}</header>{children}</dialog>;
}
