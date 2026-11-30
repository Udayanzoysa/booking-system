'use client';

const SLOT_SKELETONS = [
  { top: '6%', height: '13%' },
  { top: '21%', height: '13%' },
  { top: '36%', height: '27%' },
  { top: '65%', height: '13%' },
  { top: '80%', height: '14%' },
];

export function CustomerCalendarSkeleton() {
  return (
    <section className="cp-calendar cp-calendar-compact cp-calendar-skeleton" role="status" aria-busy="true" aria-label="Loading sessions calendar">
      <header className="cp-calendar-toolbar">
        <div className="cp-calendar-heading">
          <span className="cp-skeleton cp-skeleton-icon" aria-hidden="true"/>
          <div style={{ display: 'grid', gap: 6 }}>
            <span className="cp-skeleton cp-skeleton-line" style={{ width: 168, height: 18 }}/>
            <span className="cp-skeleton cp-skeleton-line" style={{ width: 112, height: 11 }}/>
          </div>
        </div>
        <div className="cp-calendar-controls" aria-hidden="true">
          <span className="cp-skeleton cp-skeleton-pill" style={{ width: 106, height: 32 }}/>
          <span className="cp-skeleton cp-skeleton-pill" style={{ width: 64, height: 32 }}/>
          <span className="cp-skeleton cp-skeleton-pill" style={{ width: 32, height: 32 }}/>
          <span className="cp-skeleton cp-skeleton-pill" style={{ width: 32, height: 32 }}/>
          <span className="cp-skeleton cp-skeleton-pill" style={{ width: 32, height: 32 }}/>
        </div>
      </header>
      <div className="cp-calendar-legend" aria-hidden="true">
        <span className="cp-skeleton cp-skeleton-pill" style={{ width: 80, height: 14 }}/>
        <span className="cp-skeleton cp-skeleton-pill" style={{ width: 72, height: 14 }}/>
        <span className="cp-skeleton cp-skeleton-pill" style={{ width: 92, height: 14 }}/>
        <span className="cp-skeleton cp-skeleton-pill" style={{ width: 78, height: 14 }}/>
        <small><span className="cp-skeleton cp-skeleton-line" style={{ width: 84, height: 11, display: 'inline-block' }}/></small>
      </div>
      <div className="cp-calendar-skeleton-body" aria-hidden="true">
        <div className="cp-calendar-skeleton-hours">
          {['07:00', '09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00'].map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
        <div className="cp-calendar-skeleton-col">
          <div className="cp-calendar-skeleton-col-head">
            <span className="cp-skeleton cp-skeleton-line" style={{ width: 120, height: 14 }}/>
            <span className="cp-skeleton cp-skeleton-line" style={{ width: 82, height: 10 }}/>
          </div>
          <div className="cp-calendar-skeleton-slots">
            {SLOT_SKELETONS.map((slot, index) => (
              <span key={index} className="cp-skeleton cp-skeleton-slot" style={{ top: slot.top, height: slot.height }}/>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function CustomerAuthSkeleton({ label = 'Signing in…' }: { label?: string }) {
  return (
    <div className="cp-auth-skeleton" role="status" aria-busy="true" aria-label={label}>
      <span className="cp-skeleton cp-skeleton-line" style={{ width: '48%', height: 12 }}/>
      <span className="cp-skeleton cp-skeleton-input" style={{ height: 42 }}/>
      <span className="cp-skeleton cp-skeleton-line" style={{ width: '36%', height: 11, marginInline: 'auto' }}/>
      <span className="cp-skeleton cp-skeleton-input" style={{ height: 42 }}/>
      <span className="cp-skeleton cp-skeleton-input" style={{ height: 42 }}/>
      <span className="cp-skeleton cp-skeleton-btn" style={{ height: 44 }}/>
    </div>
  );
}

export function CustomerBookingsSkeleton() {
  return (
    <div className="cp-bookings-skeleton" role="status" aria-busy="true" aria-label="Loading your bookings">
      {[0, 1, 2].map((index) => (
        <article key={index} className="cp-player-booking cp-booking-skeleton" aria-hidden="true">
          <div className="cp-player-booking-main" style={{ flex: 1 }}>
            <div className="cp-player-booking-title">
              <span className="cp-skeleton cp-skeleton-line" style={{ width: 140, height: 16 }}/>
              <span className="cp-skeleton cp-skeleton-pill" style={{ width: 76, height: 20 }}/>
            </div>
            <div className="cp-player-booking-meta">
              <span className="cp-skeleton cp-skeleton-line" style={{ width: '68%', height: 13 }}/>
            </div>
          </div>
          <div className="cp-player-booking-actions">
            <span className="cp-skeleton cp-skeleton-pill" style={{ width: 92, height: 34 }}/>
            <span className="cp-skeleton cp-skeleton-pill" style={{ width: 110, height: 34 }}/>
          </div>
        </article>
      ))}
    </div>
  );
}

export function CustomerProfileSkeleton() {
  return (
    <section className="cp-profile-pane" role="status" aria-busy="true" aria-label="Loading player profile">
      <div className="cp-profile-grid">
        <div className="cp-profile-col">
          <article className="cp-profile-card" aria-hidden="true">
            <span className="cp-skeleton cp-skeleton-line" style={{ width: '42%', height: 18 }}/>
            <span className="cp-skeleton cp-skeleton-input"/>
            <span className="cp-skeleton cp-skeleton-input"/>
            <span className="cp-skeleton cp-skeleton-input"/>
            <span className="cp-skeleton cp-skeleton-btn"/>
          </article>
        </div>
        <article className="cp-profile-card cp-history-card" aria-hidden="true">
          <span className="cp-skeleton cp-skeleton-line" style={{ width: '45%', height: 18 }}/>
          <span className="cp-skeleton cp-skeleton-card" style={{ height: 74 }}/>
          <span className="cp-skeleton cp-skeleton-card" style={{ height: 74 }}/>
          <span className="cp-skeleton cp-skeleton-card" style={{ height: 74 }}/>
        </article>
      </div>
    </section>
  );
}
