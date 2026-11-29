export type ScheduleWindow = { startsAt: Date; endsAt: Date };

function resolveBranchInstant(localIso: string, timeZone: string): Date {
  const target = Date.parse(localIso + 'Z');
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23', timeZone,
  });
  const localValue = (instant: number) => formatter.format(instant).replace(' ', 'T');
  for (const dayOffset of [-1, 0, 1]) {
    const sample = target + dayOffset * 86_400_000;
    const offset = Date.parse(localValue(sample) + ':00Z') - sample;
    const candidate = target - offset;
    if (localValue(candidate) === localIso) return new Date(candidate);
  }
  return new Date(target);
}

function addDays(day: string, offset: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + offset, 12)).toISOString().slice(0, 10);
}

export function isWeekendDay(day: string): boolean {
  const [year, month, date] = day.split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, date, 12)).getUTCDay();
  return weekday === 0 || weekday === 6;
}

/**
 * Build schedule windows in the branch's local timezone:
 * - Weekdays (Mon–Fri): hourly 1-hour slots from 07:00 to 23:00.
 * - Weekends (Sat–Sun): daytime hourly 1-hour slots from 07:00 to 17:00,
 *   plus fixed 2-hour night blocks: 17:00–19:00, 19:00–21:00, 21:00–23:00, 23:00–01:00.
 */
export function buildScheduleWindows(startDate: string, days: number, timeZone: string, now = Date.now()): ScheduleWindow[] {
  const windows: ScheduleWindow[] = [];
  for (let offset = 0; offset < days; offset++) {
    const day = addDays(startDate, offset);
    const nextDay = addDays(day, 1);
    const weekend = isWeekendDay(day);
    const hours: Array<[string, string]> = [];

    const daytimeEnd = weekend ? 17 : 23;
    for (let hour = 7; hour < daytimeEnd; hour++) {
      hours.push([
        `${day}T${String(hour).padStart(2, '0')}:00`,
        `${day}T${String(hour + 1).padStart(2, '0')}:00`,
      ]);
    }
    if (weekend) {
      hours.push(
        [`${day}T17:00`, `${day}T19:00`],
        [`${day}T19:00`, `${day}T21:00`],
        [`${day}T21:00`, `${day}T23:00`],
        [`${day}T23:00`, `${nextDay}T01:00`],
      );
    }

    for (const [startLocal, endLocal] of hours) {
      const startsAt = resolveBranchInstant(startLocal, timeZone);
      const endsAt = resolveBranchInstant(endLocal, timeZone);
      if (+startsAt > now && +endsAt > +startsAt) {
        windows.push({ startsAt, endsAt });
      }
    }
  }
  return windows;
}

export function currentCivilDay(timeZone: string, instant = Date.now()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(instant);
}
