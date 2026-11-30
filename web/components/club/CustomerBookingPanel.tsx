'use client';

import { ArrowRight, CalendarDays, Clock3, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { civilDay, formatTime12h } from '../../lib/dates';
import { bookingRangeSummary } from '../../lib/booking-range';
import { useLanguage } from '../../lib/i18n';
import type { CalendarLane, CalendarSlot } from '../Calendar';
import { formatBookingMoney } from '../BookingDialog';

type Branch = { id: string; name: string; lanes?: CalendarLane[] };
type Props = {
  branches: Branch[];
  branchId: string;
  lanes: CalendarLane[];
  date: string;
  today: string;
  timeZone: string;
  currency: string;
  slots: CalendarSlot[];
  selectedSlot?: CalendarSlot;
  selectedSlots: CalendarSlot[];
  endSlots: CalendarSlot[];
  selectedEndSlotId: string;
  now: number;
  loading: boolean;
  signedIn: boolean;
  ownSlotIds?: readonly string[];
  ownSlotStates?: Readonly<Record<string, 'hold' | 'review' | 'deposit'>>;
  contactPhone: string;
  contactHref: string;
  onBranchChange: (id: string) => void;
  onDateChange: (date: string) => void;
  onSlotChange: (id: string) => void;
  onEndSlotChange: (id: string) => void;
  onContinue: (slot: CalendarSlot) => void;
};
const clock = (value: string, timeZone: string) => formatTime12h(value, timeZone);

export function CustomerBookingPanel(props: Props) {
  const { t, lang } = useLanguage();
  const { selectedSlot: slot, timeZone, currency } = props;
  const range = bookingRangeSummary(props.selectedSlots);
  const selectedDate = slot ? civilDay(new Date(slot.startsAt), timeZone) : props.date;
  const isWeekend = ['Sat', 'Sun'].includes(
    new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short' }).format(new Date(selectedDate + 'T12:00:00Z')),
  );
  const daySlots = props.slots.filter(item => civilDay(new Date(item.startsAt), timeZone) === selectedDate && Date.parse(item.startsAt) > props.now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const available = Boolean(range && slot?.status === 'AVAILABLE' && Date.parse(slot.startsAt) > props.now);
  const inquiry = Boolean(slot && ['HELD', 'RESERVED'].includes(slot.status) && Date.parse(slot.startsAt) > props.now);
  const ownState = inquiry && slot ? (props.ownSlotStates?.[slot.id] ?? (props.ownSlotIds?.includes(slot.id) ? 'hold' : undefined)) : undefined;
  const isOwnBooking = Boolean(ownState);
  const summary = inquiry ? slot : range;
  const duration = summary ? (Date.parse(summary.endsAt) - Date.parse(summary.startsAt)) / 60_000 : 0;
  const durationLabel = duration % 60 === 0
    ? (lang === 'si' ? `${duration / 60} පැය` : `${duration / 60} ${duration === 60 ? 'hour' : 'hours'}`)
    : (lang === 'si' ? `${duration} මිනිත්තු` : `${duration} minutes`);

  const slotLane = slot ? props.lanes.find(item => item.id === slot.laneId) : undefined;
  const groundName = slotLane?.name ?? (props.lanes.length ? props.lanes.map(item => item.name).join(' · ') : t('indoorGround'));
  const isSkeleton = props.loading && (!props.lanes.length || !props.slots.length);

  const ctaLabel = ownState === 'deposit' ? t('payBalance') : ownState === 'review' ? t('viewSlipStatus') : ownState === 'hold' ? t('confirmBooking') : props.signedIn ? t('reserveSession') : t('continueToBooking');

  return <>
  <aside className="cp-booking-panel" aria-labelledby="session-panel-title" aria-busy={props.loading}>
    <div className="cp-panel-title"><span className="cp-panel-icon"><CalendarDays size={21}/></span><div><p>{t('yourGameYourTime')}</p><h2 id="session-panel-title">{t('bookYourSession')}</h2></div></div>
    <div className="cp-panel-fields">
      <div className="cp-panel-field-pair cp-panel-arena-date">
        <label><span><MapPin size={14}/> {t('arenaLabel')}</span>{isSkeleton && !props.branches.length ? <span className="cp-skeleton cp-skeleton-input" aria-hidden="true"/> : <select value={props.branchId} disabled={!props.branches.length} onChange={event => props.onBranchChange(event.target.value)}>
          {!props.branches.length && <option value="">—</option>}
          {props.branches.map(branch => <option value={branch.id} key={branch.id}>{branch.name}</option>)}
        </select>}</label>
        <label><span><CalendarDays size={14}/> {t('bookingDate')}</span>{isSkeleton && !props.branches.length ? <span className="cp-skeleton cp-skeleton-input" aria-hidden="true"/> : <input type="date" min={props.today} value={selectedDate} onChange={event => props.onDateChange(event.target.value || props.today)}/>}</label>
      </div>
      <div className="cp-panel-field-pair cp-panel-time-pair"><label><span><Clock3 size={14}/> {t('startTime')}</span>{isSkeleton ? <span className="cp-skeleton cp-skeleton-input" aria-hidden="true"/> : <select value={slot?.id ?? ''} onChange={event => props.onSlotChange(event.target.value)} disabled={props.loading || !daySlots.length}>
        {!slot && <option value="">{props.loading ? 'Checking…' : daySlots.length ? t('chooseTime') : '—'}</option>}
        {daySlots.map(item => {
          const itemLane = props.lanes.length > 1 ? props.lanes.find(lane => lane.id === item.laneId)?.name : undefined;
          const itemState = ['HELD', 'RESERVED'].includes(item.status) ? (props.ownSlotStates?.[item.id] ?? (props.ownSlotIds?.includes(item.id) ? 'hold' : undefined)) : undefined;
          const itemSuffix = item.status === 'AVAILABLE' ? ''
            : itemState === 'deposit' ? ` · ${t('payBalanceShort')}`
            : itemState === 'review' ? ` · ${t('slipPending')}`
            : itemState === 'hold' ? ` · ${t('confirmBooking')}`
            : ['HELD', 'RESERVED'].includes(item.status) ? ` · ${t('callClub')}`
            : item.status === 'PAID' ? ` · ${t('legendBooked')}`
            : ` · ${t('legendUnavailable')}`;
          return <option key={item.id} value={item.id} disabled={!['AVAILABLE', 'HELD', 'RESERVED'].includes(item.status)}>
            {clock(item.startsAt, timeZone)}{itemLane ? ` · ${itemLane}` : ''}{itemSuffix}
          </option>;
        })}
      </select>}</label><label><span><Clock3 size={14}/> {t('endTime')}</span>{isSkeleton ? <span className="cp-skeleton cp-skeleton-input" aria-hidden="true"/> : <select value={inquiry ? slot?.id ?? '' : props.selectedEndSlotId} onChange={event => props.onEndSlotChange(event.target.value)} disabled={props.loading || !props.endSlots.length || Boolean(inquiry)}>
        {inquiry && slot ? <option value={slot.id}>{clock(slot.endsAt, timeZone)}</option> : <>
          {!props.selectedEndSlotId && <option value="">{t('chooseTime')}</option>}
          {props.endSlots.map(item => <option key={item.id} value={item.id}>{clock(item.endsAt, timeZone)}</option>)}
        </>}
      </select>}</label></div>
      <p className="cp-form-note" style={{ margin: 0 }}>{isWeekend ? t('weekendFixedNote') : t('dragHint')}</p>
    </div>
    {isSkeleton ? (
      <div className="cp-session-summary cp-summary-skeleton" aria-hidden="true">
        <div className="cp-summary-ground">
          <div style={{ flex: 1, display: 'grid', gap: 6 }}>
            <span className="cp-skeleton cp-skeleton-line" style={{ width: '58%', height: 14 }}/>
            <span className="cp-skeleton cp-skeleton-line" style={{ width: '44%', height: 11 }}/>
          </div>
          <span className="cp-skeleton cp-skeleton-pill" style={{ width: 68, height: 22 }}/>
        </div>
        <div className="cp-summary-total">
          <span className="cp-skeleton cp-skeleton-line" style={{ width: 72, height: 12 }}/>
          <span className="cp-skeleton cp-skeleton-line" style={{ width: 92, height: 24 }}/>
        </div>
      </div>
    ) : (
      <div className="cp-session-summary" aria-live="polite"><div className="cp-summary-ground"><div><strong>{groundName}</strong><span>{t('indoorGround')} · {summary ? durationLabel : t('chooseTime')}</span></div><span className={'cp-session-tag ' + (inquiry ? 'inquiry' : available ? 'available' : '')}>{ownState === 'deposit' ? t('yourDepositBooked') : ownState === 'review' ? t('yourSlipInReview') : ownState === 'hold' ? t('yourTentativeHold') : inquiry ? t('callToArrange') : available ? t('availableTag') : t('chooseTime')}</span></div>
        <div className="cp-summary-total"><span>{t('sessionTotal')}</span><strong>{summary?.price != null ? formatBookingMoney(summary.price, currency) : '—'}</strong></div>
      </div>
    )}
    <div className="cp-panel-bottom">
      {isSkeleton ? (
        <span className="cp-skeleton cp-skeleton-btn" aria-hidden="true"/>
      ) : (
        <>
          {ownState === 'deposit' ? <p className="cp-panel-explainer">{t('depositConfirmedHint')}</p> : ownState === 'review' ? <p className="cp-panel-explainer">{t('slipReviewPanelHint')}</p> : ownState === 'hold' ? <p className="cp-panel-explainer">{t('holdWarningBanner')}</p> : inquiry ? <p className="cp-panel-explainer">{t('callToArrange')}</p> : !available && <p className="cp-panel-explainer">{t('dragHint')}</p>}
          {inquiry && !isOwnBooking ? (
            <a className="cp-primary cp-reserve-button" href={props.contactHref}>{t('callTheClub')} ({props.contactPhone}) <Phone size={17}/></a>
          ) : (
            <button className="cp-primary cp-reserve-button" type="button" disabled={props.loading || !slot || !available && !isOwnBooking} onClick={() => { if (slot) props.onContinue(slot); }}>{ctaLabel}<ArrowRight size={17}/></button>
          )}
        </>
      )}
      <p className="cp-panel-assurance"><ShieldCheck size={14}/>{props.signedIn ? t('assuranceSignedIn') : t('assuranceGuest')}</p>
      <a className="cp-panel-help" href={props.contactHref}><Phone size={14}/> {t('needHelp')} <strong>{props.contactPhone}</strong></a>
    </div>
  </aside>
  {!isSkeleton && summary && slot && (
    <div className="cp-mobile-dock" role="region" aria-label="Selected session">
      <div className="cp-mobile-dock-info">
        <strong>{clock(summary.startsAt, timeZone)}–{clock(summary.endsAt, timeZone)}</strong>
        <span>{groundName} · {durationLabel} · <b>{summary.price != null ? formatBookingMoney(summary.price, currency) : '—'}</b></span>
      </div>
      {inquiry && !isOwnBooking ? (
        <a className="cp-primary cp-mobile-dock-btn" href={props.contactHref}>{t('callClub')} <Phone size={15}/></a>
      ) : (
        <button className="cp-primary cp-mobile-dock-btn" type="button" disabled={props.loading || !available && !isOwnBooking} onClick={() => props.onContinue(slot)}>
          {ctaLabel} <ArrowRight size={15}/>
        </button>
      )}
    </div>
  )}
  </>;
}
