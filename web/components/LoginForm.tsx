'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { Principal } from '../lib/session';
import { hasDashboardAccess } from '../lib/dashboard-access';
import { LanguageToggle } from '../lib/i18n';

const REMEMBERED_LOGIN_KEY = 'strikz-admin-login-email';

export default function LoginForm({ destination, serviceUnavailable, initialTenantSlug }: { destination: string; serviceUnavailable: boolean; initialTenantSlug?: string }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(true);
  const [email, setEmail] = useState('');
  const [slug, setSlug] = useState(initialTenantSlug ?? process.env.NEXT_PUBLIC_CUSTOMER_TENANT_SLUG?.trim() ?? 'strikzclub-homagama');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(serviceUnavailable ? 'The booking service is unavailable. Try signing in again shortly.' : '');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REMEMBERED_LOGIN_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as { email?: string; tenantSlug?: string };
      if (parsed.email) setEmail(parsed.email);
      if (parsed.tenantSlug) setSlug(parsed.tenantSlug);
    } catch { /* Safe optional storage */ }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    const enteredSlug = String(fields.get('tenantSlug')).trim();
    const enteredEmail = String(fields.get('email')).trim();
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/session', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', tenantSlug: enteredSlug, email: enteredEmail, password: fields.get('password') }),
      });
      const result: { principal?: Principal; message?: string } = await response.json();
      if (!response.ok || !result.principal) throw new Error(result.message ?? 'Could not sign in.');
      try {
        if (rememberEmail) window.localStorage.setItem(REMEMBERED_LOGIN_KEY, JSON.stringify({ email: enteredEmail, tenantSlug: enteredSlug }));
        else window.localStorage.removeItem(REMEMBERED_LOGIN_KEY);
      } catch { /* Safe optional storage */ }
      sessionStorage.removeItem('techwing-booking-session');
      router.replace(hasDashboardAccess(result.principal.permissions) ? destination : '/book');
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not sign in. Try again.');
      setPending(false);
    }
  }

  return <main className="staff-login">
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', maxWidth: '1080px', marginInline: 'auto' }}>
      <Link href="/" className="staff-login-back"><ArrowLeft size={16} /> Back to Strikz Club</Link>
      <LanguageToggle />
    </div>
    <section className="staff-login-card" aria-labelledby="staff-login-title">
      <div className="staff-login-brand"><Image src="/techwing.png" width={190} height={190} alt="Techwing Solutions" priority /></div>
      <span className="staff-login-icon"><LockKeyhole size={19} /></span>
      <h1 id="staff-login-title">Admin &amp; Staff sign in</h1>
      <p>Sign in with your Strikz Club admin or staff account to manage bookings, payments, and schedules.</p>
      <form onSubmit={submit} aria-busy={pending}>
        <label>Arena slug<input name="tenantSlug" value={slug} onChange={(event) => setSlug(event.target.value)} required autoComplete="organization" maxLength={100} placeholder="strikzclub-homagama" /></label>
        <label>Email address<input name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="username" maxLength={254} placeholder="admin@strikzclub.test or staff@strikzclub.test" /></label>
        <label>Password
          <span className="pw-input-wrap">
            <input name="password" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" maxLength={128} />
            <button type="button" className="pw-eye-btn" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)}>
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        </label>
        <label style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px', fontWeight: 500, fontSize: '12px', color: '#4c6278' }}>
          <input type="checkbox" checked={rememberEmail} onChange={(event) => setRememberEmail(event.target.checked)} style={{ width: 'auto' }} />
          Save login email safely on this device (passwords are never saved)
        </label>
        {error && <p className="staff-login-error" role="alert">{error}</p>}
        <button type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}<ArrowRight size={17} /></button>
      </form>
      <p className="staff-login-player">Booking a session? <Link href="/book">Open player bookings</Link></p>
    </section>
  </main>;
}
