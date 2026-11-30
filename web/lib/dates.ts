export function civilDay(value: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(value);
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value;
  return [part('year'), part('month'), part('day')].join('-');
}

export function shiftDay(day: string, count: number): string {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

export function weekStart(day: string): string {
  const weekday = new Date(day + 'T12:00:00Z').getUTCDay();
  return shiftDay(day, -((weekday + 6) % 7));
}

export function branchMidnight(day: string, timeZone: string): string {
  const target = Date.parse(day + 'T00:00:00Z');
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  let current = target;
  for (let attempt = 0; attempt < 4; attempt++) {
    const parts = Object.fromEntries(formatter.formatToParts(current).map(({ type, value }) => [type, value]));
    const shown = Date.parse(parts.year + '-' + parts.month + '-' + parts.day + 'T' + parts.hour + ':' + parts.minute + ':' + parts.second + 'Z');
    if (shown === target) return new Date(current).toISOString();
    current += target - shown;
  }
  return new Date(current).toISOString();
}

/** Formats an instant in 12-hour AM/PM clock time for customer-facing views. */
export function formatTime12h(value: string | Date, timeZone: string, compact = false): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (compact) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).formatToParts(date);
    const hour = parts.find((p) => p.type === 'hour')?.value ?? '';
    const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
    const dayPeriod = (parts.find((p) => p.type === 'dayPeriod')?.value ?? '').toUpperCase();
    return minute === '00' ? `${hour} ${dayPeriod}` : `${hour}:${minute} ${dayPeriod}`;
  }
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/** Formats a 0-23 hour integer as a compact 12-hour AM/PM rail label. */
export function formatHourLabel12h(hour24: number): string {
  const h = ((hour24 % 24) + 24) % 24;
  return `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
}

/** Formats date + 12-hour AM/PM time consistently for customer summaries and slips. */
export function formatDateTime12h(value: string | Date, timeZone: string): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  const datePart = new Intl.DateTimeFormat('en-GB', { timeZone, dateStyle: 'medium' }).format(date);
  return `${datePart}, ${formatTime12h(date, timeZone)}`;
}

