'use client';

import { useQuery } from '@tanstack/react-query';
import { Check, Download, Eye, EyeOff, KeyRound, ReceiptText, ShieldCheck, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, apiOrigin, json } from '../../lib/api';
import { useLanguage } from '../../lib/i18n';
import { formatBookingMoney } from '../BookingDialog';

type CustomerProfile = {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  googleLinked?: boolean;
  hasPassword?: boolean;
};

type PaymentTransactionItem = {
  id: string;
  bookingId: string;
  type: 'COLLECTION' | 'REFUND' | 'WALLET_CREDIT';
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED';
  method: string;
  amount: string;
  currency: string;
  processedAt?: string | null;
  createdAt: string;
  laneName?: string;
  startsAt?: string;
  timeZone?: string;
};

type HistorySlipItem = {
  id: string;
  bookingId: string;
  amount: string;
  currency: string;
  reference?: string | null;
  fileName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote?: string | null;
  createdAt: string;
  laneName?: string;
  startsAt?: string;
};

type PaymentHistoryResponse = {
  transactions: PaymentTransactionItem[];
  slips: HistorySlipItem[];
};

const methodLabels: Record<string, string> = {
  CASH: 'Cash',
  CARD: 'Card',
  BANK_TRANSFER: 'Bank transfer',
  ONLINE_GATEWAY: 'PayHere',
  WALLET: 'Wallet',
};

export function CustomerProfilePanel({
  token,
  profile,
  timeZone,
  groundFallback,
  onProfileUpdated,
  onOpenGoogleLink,
}: {
  token: string;
  profile: CustomerProfile;
  timeZone: string;
  groundFallback?: string;
  onProfileUpdated: () => void;
  onOpenGoogleLink: () => void;
}) {
  const { t } = useLanguage();
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [downloadError, setDownloadError] = useState('');

  const history = useQuery({
    queryKey: ['customer', token, 'payment-history'],
    queryFn: ({ signal }) => api<PaymentHistoryResponse>('/payments/my-history', token, { signal }),
    enabled: Boolean(token),
  });

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingProfile(true);
    setProfileError('');
    setProfileNotice('');
    try {
      await api('/customers/me', token, json('PATCH', { name: name.trim(), phone: phone.trim() || undefined }));
      setProfileNotice(t('profileSavedNotice'));
      onProfileUpdated();
    } catch (reason) {
      setProfileError(reason instanceof Error ? reason.message : 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError('');
    setPasswordNotice('');
    if (newPassword !== confirmPassword) {
      setPasswordError(t('passwordMismatchError'));
      return;
    }
    setSavingPassword(true);
    try {
      await api('/auth/password', token, json('POST', {
        ...(profile.hasPassword ? { currentPassword } : {}),
        newPassword,
      }));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordNotice(t('passwordUpdatedNotice'));
      onProfileUpdated();
    } catch (reason) {
      setPasswordError(reason instanceof Error ? reason.message : 'Could not update password.');
    } finally {
      setSavingPassword(false);
    }
  }

  async function downloadSlip(slip: HistorySlipItem) {
    setDownloadError('');
    try {
      const response = await fetch(apiOrigin + '/api/payments/bank-transfer-slips/' + slip.id + '/attachment', {
        headers: { Authorization: 'Bearer ' + token },
      });
      if (!response.ok) throw new Error('Could not download transfer slip.');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = slip.fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1_000);
    } catch (reason) {
      setDownloadError(reason instanceof Error ? reason.message : 'Could not download transfer slip.');
    }
  }

  const formatStamp = (value: string, zone = timeZone) =>
    new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: zone }).format(new Date(value));

  const txList = history.data?.transactions ?? [];
  const slipList = history.data?.slips ?? [];

  return (
    <section className="cp-profile-pane" aria-label={t('tabMyProfile')}>
      <div className="cp-profile-grid">
        <div className="cp-profile-col">
          <article className="cp-profile-card">
            <header>
              <User size={18}/>
              <h3>{t('profileAccountTitle')}</h3>
            </header>
            <form onSubmit={(event) => { void saveProfile(event); }}>
              <label>
                {t('fullName')}
                <input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)}/>
              </label>
              {profile.email && (
                <label>
                  {t('emailAddress')}
                  <input disabled readOnly value={profile.email}/>
                </label>
              )}
              <label>
                {t('mobileNumber')}
                <input required type="tel" maxLength={24} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('mobilePlaceholder')}/>
              </label>
              <div className="cp-profile-google-row">
                <span><ShieldCheck size={15}/> {t('googleAccountLabel')}</span>
                {profile.googleLinked ? (
                  <span className="cp-google-connected"><Check size={14}/>{t('googleConnected')}</span>
                ) : (
                  <button type="button" className="cp-secondary" onClick={onOpenGoogleLink}>{t('connectGoogle')}</button>
                )}
              </div>
              {profileError && <p className="cp-error" role="alert">{profileError}</p>}
              {profileNotice && <p className="cp-checkout-success" role="status"><Check size={16}/>{profileNotice}</p>}
              <button type="submit" className="cp-primary" disabled={savingProfile}>
                {savingProfile ? t('savingText') : t('saveProfileBtn')}
              </button>
            </form>
          </article>

          <article className="cp-profile-card">
            <header>
              <KeyRound size={18}/>
              <h3>{profile.hasPassword ? t('passwordSectionTitle') : t('setPasswordSectionTitle')}</h3>
            </header>
            <form onSubmit={(event) => { void savePassword(event); }}>
              {profile.hasPassword && (
                <label>
                  {t('currentPasswordLabel')}
                  <span className="pw-input-wrap">
                    <input required type={showCurrent ? 'text' : 'password'} maxLength={128} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password"/>
                    <button type="button" className="pw-eye-btn" aria-label={showCurrent ? t('hidePassword') : t('showPassword')} onClick={() => setShowCurrent((v) => !v)}>
                      {showCurrent ? <EyeOff size={15}/> : <Eye size={15}/>}
                    </button>
                  </span>
                </label>
              )}
              <label>
                {t('newPasswordLabel')}
                <span className="pw-input-wrap">
                  <input required type={showNew ? 'text' : 'password'} minLength={8} maxLength={128} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password"/>
                  <button type="button" className="pw-eye-btn" aria-label={showNew ? t('hidePassword') : t('showPassword')} onClick={() => setShowNew((v) => !v)}>
                    {showNew ? <EyeOff size={15}/> : <Eye size={15}/>}
                  </button>
                </span>
              </label>
              <label>
                {t('confirmPasswordLabel')}
                <input required type={showNew ? 'text' : 'password'} minLength={8} maxLength={128} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password"/>
              </label>
              <p className="cp-form-note" style={{ margin: 0 }}>{t('passwordHint8')}</p>
              {passwordError && <p className="cp-error" role="alert">{passwordError}</p>}
              {passwordNotice && <p className="cp-checkout-success" role="status"><Check size={16}/>{passwordNotice}</p>}
              <button type="submit" className="cp-primary" disabled={savingPassword}>
                {savingPassword ? t('savingText') : (profile.hasPassword ? t('updatePasswordBtn') : t('setPasswordBtn'))}
              </button>
            </form>
          </article>
        </div>

        <article className="cp-profile-card cp-history-card">
          <header>
            <ReceiptText size={18}/>
            <h3>{t('paymentHistoryTitle')}</h3>
          </header>
          {history.isPending && (
            <ul className="cp-history-list" role="status" aria-busy="true" aria-label={t('loadingBookings')}>
              {[0, 1, 2].map((index) => (
                <li key={index} aria-hidden="true">
                  <div style={{ flex: 1, display: 'grid', gap: 6 }}>
                    <span className="cp-skeleton cp-skeleton-line" style={{ width: '48%', height: 14 }}/>
                    <span className="cp-skeleton cp-skeleton-line" style={{ width: '68%', height: 12 }}/>
                    <span className="cp-skeleton cp-skeleton-line" style={{ width: '40%', height: 10 }}/>
                  </div>
                  <span className="cp-skeleton cp-skeleton-pill" style={{ width: 62, height: 22 }}/>
                </li>
              ))}
            </ul>
          )}
          {history.error && <p className="cp-error" role="alert">{history.error.message}</p>}
          {downloadError && <p className="cp-error" role="alert">{downloadError}</p>}
          {!history.isPending && !txList.length && !slipList.length && (
            <p className="cp-muted">{t('noPaymentHistory')}</p>
          )}

          {Boolean(txList.length) && (
            <div className="cp-history-section">
              <h4>{t('verifiedPaymentsLabel')}</h4>
              <ul className="cp-history-list">
                {txList.map((tx) => (
                  <li key={tx.id}>
                    <div>
                      <strong>{formatBookingMoney(tx.amount, tx.currency)} · {methodLabels[tx.method] ?? tx.method}</strong>
                      <span>
                        {tx.laneName || groundFallback || t('indoorGround')}
                        {tx.startsAt ? ' · ' + formatStamp(tx.startsAt, tx.timeZone ?? timeZone) : ''}
                      </span>
                      <small>Recorded {formatStamp(tx.processedAt ?? tx.createdAt)} · Booking #{tx.bookingId.slice(0, 8).toUpperCase()}</small>
                    </div>
                    <span className={'cp-slip-mini ' + (tx.status === 'SUCCEEDED' ? 'approved' : tx.status === 'FAILED' ? 'rejected' : 'pending')}>
                      {tx.type === 'REFUND' ? 'Refund' : tx.status === 'SUCCEEDED' ? 'Paid' : tx.status === 'FAILED' ? 'Failed' : 'Pending'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {Boolean(slipList.length) && (
            <div className="cp-history-section">
              <h4>{t('transferSlipsHistoryLabel')}</h4>
              <ul className="cp-history-list">
                {slipList.map((slip) => (
                  <li key={slip.id}>
                    <div>
                      <strong>{formatBookingMoney(slip.amount, slip.currency)}</strong>
                      <span>
                        {slip.laneName || groundFallback || t('indoorGround')}
                        {slip.startsAt ? ' · ' + formatStamp(slip.startsAt) : ''}
                      </span>
                      <small>
                        Submitted {formatStamp(slip.createdAt)}
                        {slip.reference ? ' · Ref: ' + slip.reference : ''}
                      </small>
                      {slip.reviewNote && <small className="cp-review-note">{t('staffNote')}: {slip.reviewNote}</small>}
                      <button type="button" className="cp-text-link cp-history-file" onClick={() => { void downloadSlip(slip); }}>
                        <Download size={13}/> {slip.fileName}
                      </button>
                    </div>
                    <span className={'cp-slip-mini ' + slip.status.toLowerCase()}>
                      {slip.status === 'PENDING' ? t('slipPending') : slip.status === 'APPROVED' ? t('slipApproved') : t('slipRejected')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
