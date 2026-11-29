'use client';

import { CalendarDays, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { bookingSlotsByIds, contiguousBookingSlots } from '../../lib/booking-range';
import { civilDay, shiftDay } from '../../lib/dates';
import { useLanguage } from '../../lib/i18n';
import { formatBookingMoney } from '../BookingDialog';
import type { CalendarLane, CalendarSlot } from '../Calendar';
import '../../app/customer-calendar.css';

type Props = {
  date: string; today: string; timeZone: string; currency: string; now: number;
  lanes: CalendarLane[]; slots: CalendarSlot[]; loading?: boolean;
  selectedSlotId?: string;
  selectedSlotIds?: readonly string[];
  ownSlotIds?: readonly string[];
  ownSlotStates?: Readonly<Record<string, 'hold' | 'review' | 'deposit'>>;
  onDateChange: (date: string) => void;
  onSlotSelect: (slot: CalendarSlot) => void;
  onRangeSelect?: (startSlotId: string, endSlotId: string) => void;
  onRefresh: () => void;
};
const dateLabel = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'));
const clock = (value: string, timeZone: string) => new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value));
const minutes = (value: string, timeZone: string) => { const [hour, minute] = clock(value, timeZone).split(':').map(Number); return hour * 60 + minute; };

export function CustomerCalendar({ date, today, timeZone, currency, now, lanes, slots, loading, selectedSlotId, selectedSlotIds, ownSlotIds = [], ownSlotStates, onDateChange, onSlotSelect, onRangeSelect, onRefresh }: Props) {
  const { t } = useLanguage();
  const [view, setView] = useState<'day' | 'week'>('day');
  const [dragAnchorId, setDragAnchorId] = useState<string | null>(null);

  useEffect(() => {
    if (!dragAnchorId) return;
    const stop = () => setDragAnchorId(null);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, [dragAnchorId]);

  const labels = {
    AVAILABLE: t('availableTag'),
    RESERVED: t('callClubStatus'),
    PAID: t('alreadyBooked'),
    HELD: t('callClubStatus'),
    MAINTENANCE: t('maintenanceStatus'),
    UNPRICED: t('contactClubStatus'),
  };

  const selected = slots.find(slot => slot.id === selectedSlotId);
  const displayDate = view === 'day' && selected ? civilDay(new Date(selected.startsAt), timeZone) : date;
  const days = Array.from({ length: view === 'week' ? 7 : 1 }, (_, index) => shiftDay(displayDate, index));
  const visible = slots.filter((slot) => lanes.some((lane) => lane.id === slot.laneId) && days.includes(civilDay(new Date(slot.startsAt), timeZone)));
  const startHour = Math.max(0, Math.min(7, ...visible.map((slot) => Math.floor(minutes(slot.startsAt, timeZone) / 60))));
  const endHour = Math.min(26, Math.max(22, ...visible.map((slot) => {
    const startDay = civilDay(new Date(slot.startsAt), timeZone);
    const endDay = civilDay(new Date(slot.endsAt), timeZone);
    const end = endDay !== startDay ? 1440 + minutes(slot.endsAt, timeZone) : minutes(slot.endsAt, timeZone);
    return Math.ceil(end / 60);
  })));
  const totalMinutes = (endHour - startHour) * 60;
  const columns = view === 'day' ? lanes.map((lane) => ({ key: lane.id, label: lane.name, note: t('indoorGround') }))
    : days.map((day) => ({ key: day, label: dateLabel(day, { weekday: 'short', day: 'numeric' }), note: dateLabel(day, { month: 'short' }) }));
  const count = visible.filter((slot) => slot.status === 'AVAILABLE' && Date.parse(slot.startsAt) > now).length;
  const hourMarks = Array.from({ length: endHour - startHour }, (_, index) => ({
    label: String((startHour + index) % 24).padStart(2, '0') + ':00', top: index * 60 / totalMinutes * 100,
  }));

  function handleDragEnter(slot: CalendarSlot) {
    if (!dragAnchorId || !onRangeSelect || slot.status !== 'AVAILABLE' || Date.parse(slot.startsAt) <= now) return;
    const anchor = slots.find(item => item.id === dragAnchorId);
    if (!anchor) return;
    const reverse = Date.parse(slot.startsAt) < Date.parse(anchor.startsAt);
    const startId = reverse ? slot.id : anchor.id;
    const endId = reverse ? anchor.id : slot.id;
    const chain = contiguousBookingSlots(slots, startId, timeZone, now);
    const endIndex = chain.findIndex(item => item.id === endId);
    if (endIndex >= 0 && bookingSlotsByIds(slots, chain.slice(0, endIndex + 1).map(item => item.id), timeZone, now).length) {
      onRangeSelect(startId, endId);
    }
  }

  return <section className={'cp-calendar cp-calendar-compact' + (view === 'week' ? ' is-week' : '')} aria-label={t('liveBookingCalendar')}>
    <header className="cp-calendar-toolbar">
      <div className="cp-calendar-heading"><CalendarDays size={18}/><div><h2>{dateLabel(displayDate, { day: 'numeric', month: 'long', ...(view === 'day' ? { year: 'numeric' } : {}) })}{view === 'week' && ' – ' + dateLabel(days[6], { day: 'numeric', month: 'short' })}</h2><p>{count} {count === 1 ? t('availableSingle') : t('availablePlural')}</p></div></div>
      <div className="cp-calendar-controls">
        <div className="cp-calendar-view" role="group" aria-label="Calendar view"><button type="button" aria-pressed={view === 'day'} onClick={() => setView('day')}>{t('dayView')}</button><button type="button" aria-pressed={view === 'week'} onClick={() => setView('week')}>{t('weekView')}</button></div>
        <button type="button" className="cp-calendar-today" onClick={() => onDateChange(today)}>{t('todayBtn')}</button>
        <button type="button" aria-label={'Previous ' + view} disabled={displayDate <= today} onClick={() => onDateChange(shiftDay(displayDate, view === 'day' ? -1 : -7) < today ? today : shiftDay(displayDate, view === 'day' ? -1 : -7))}><ChevronLeft size={17}/></button>
        <button type="button" aria-label={'Next ' + view} onClick={() => onDateChange(shiftDay(displayDate, view === 'day' ? 1 : 7))}><ChevronRight size={17}/></button>
        <button type="button" aria-label="Refresh calendar" disabled={loading} onClick={onRefresh}><RefreshCw size={15} className={loading ? 'cp-spinning' : ''}/></button>
      </div>
    </header>
    <div className="cp-calendar-legend"><span><i className="available"/>{t('legendAvailable')}</span><span><i className="held"/>{t('legendCall')}</span><span><i className="reserved"/>{t('legendBooked')}</span><span><i className="maintenance"/>{t('legendUnavailable')}</span><small>{timeZone.replaceAll('_', ' ')}</small></div>
    {!columns.length ? <div className="cp-calendar-empty">No ground is configured yet.</div> : <div className="cp-calendar-scroll" aria-label="Session times">
      <div className={'cp-calendar-grid ' + (view === 'week' ? 'cp-calendar-week' : '')} style={{ '--cp-columns': columns.length, userSelect: dragAnchorId ? 'none' : undefined } as CSSProperties}>
        <div className="cp-calendar-corner">TIME</div>
        {columns.map((column) => <div className="cp-calendar-column-title" key={column.key}><strong>{column.label}</strong><span>{column.note}</span></div>)}
        <div className="cp-calendar-hours">{hourMarks.map(mark => <span key={mark.label} style={{ top: mark.top + '%' }}>{mark.label}</span>)}</div>
        {columns.map((column) => <div className="cp-calendar-day" key={column.key}>
          {hourMarks.map(mark => <i key={mark.label} className="cp-calendar-hour-rule" aria-hidden="true" style={{ top: mark.top + '%' }}/>) }
          {visible.filter((slot) => view === 'day' ? slot.laneId === column.key : civilDay(new Date(slot.startsAt), timeZone) === column.key).map((slot) => {
            const laneIndex = Math.max(0, lanes.findIndex((lane) => lane.id === slot.laneId));
            const duration = Math.min(endHour * 60 - minutes(slot.startsAt, timeZone), (Date.parse(slot.endsAt) - Date.parse(slot.startsAt)) / 60_000);
            const available = slot.status === 'AVAILABLE' && Date.parse(slot.startsAt) > now;
            const past = Date.parse(slot.startsAt) <= now;
            const inquiry = ['HELD', 'RESERVED'].includes(slot.status) && Date.parse(slot.startsAt) > now;
            const ownState = inquiry ? (ownSlotStates?.[slot.id] ?? (ownSlotIds.includes(slot.id) ? 'hold' : undefined)) : undefined;
            const ownLabel = ownState === 'deposit' ? t('yourDepositBooked') : ownState === 'review' ? t('yourSlipInReview') : ownState === 'hold' ? t('yourTentativeHold') : undefined;
            const lane = lanes[laneIndex];
            const selected = selectedSlotIds ? selectedSlotIds.includes(slot.id) : slot.id === selectedSlotId;
            return <button type="button" key={slot.id} disabled={!available && !inquiry} aria-pressed={available || inquiry ? selected : undefined} className={'cp-calendar-slot ' + slot.status.toLowerCase() + (past ? ' is-past' : '') + (selected ? ' is-selected' : '')}
              style={{ top: `calc(${(minutes(slot.startsAt, timeZone) - startHour * 60) / totalMinutes * 100}% + 2px)`, height: `calc(${duration / totalMinutes * 100}% - 4px)`, ...(view === 'week' ? { width: `calc(${100 / lanes.length}% - 6px)`, left: `calc(${laneIndex * 100 / lanes.length}% + 3px)` } : {}) }}
              aria-label={`${dateLabel(civilDay(new Date(slot.startsAt), timeZone), { weekday: 'long', day: 'numeric', month: 'long' })}, ${lane?.name}, ${clock(slot.startsAt, timeZone)} to ${clock(slot.endsAt, timeZone)}, ${available ? formatBookingMoney(slot.price ?? 0, currency) + ', available' : ownLabel ?? labels[slot.status]}`}
              onPointerDown={(event) => {
                if (available && event.button === 0) {
                  setDragAnchorId(slot.id);
                  onSlotSelect(slot);
                }
              }}
              onPointerEnter={() => handleDragEnter(slot)}
              onClick={(event) => {
                if (!available || event.detail === 0) onSlotSelect(slot);
              }}>
              <strong>{clock(slot.startsAt, timeZone)}–{clock(slot.endsAt, timeZone)}</strong>
              {view === 'week' && lanes.length > 1 && <span className="cp-calendar-slot-lane">{lane?.name}</span>}
              <span>{slot.status === 'PAID' ? t('alreadyBooked') : available ? formatBookingMoney(slot.price ?? 0, currency) : past ? t('pastSession') : ownLabel ?? labels[slot.status]}</span>
            </button>;
          })}
        </div>)}
      </div>
    </div>}
    {!visible.length && <p className="cp-calendar-empty">No sessions scheduled for this {view}. Choose another date or call the club.</p>}
  </section>;
}
