import { parseDate } from './http';

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Monday-based week start. */
export function startOfWeek(d: Date): Date {
  const x = startOfDay(d);
  const day = x.getDay(); // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(x, diff);
}

export function startOfMonth(d: Date): Date {
  const x = startOfDay(d);
  x.setDate(1);
  return x;
}

export function addMonths(d: Date, n: number): Date {
  const x = new Date(d);
  x.setMonth(x.getMonth() + n);
  return x;
}

export interface DateRangeQuery {
  preset?: string;
  from?: string;
  to?: string;
}

export interface DateRange {
  from: Date;
  to: Date;
  preset: string;
}

/** Converts a preset or custom from/to into an inclusive-start, exclusive-end range. */
export function resolveRange(q: DateRangeQuery, defaultPreset = 'thisMonth'): DateRange {
  const today = startOfDay(new Date());
  const hasCustom = Boolean(q.from || q.to);
  const preset = q.preset || (hasCustom ? 'custom' : defaultPreset);

  let from: Date;
  let to: Date;

  switch (preset) {
    case 'today':
      from = today;
      to = addDays(today, 1);
      break;
    case 'yesterday':
      from = addDays(today, -1);
      to = today;
      break;
    case 'last7':
      from = addDays(today, -6);
      to = addDays(today, 1);
      break;
    case 'thisMonth':
      from = startOfMonth(today);
      to = addMonths(from, 1);
      break;
    case 'lastMonth':
      to = startOfMonth(today);
      from = addMonths(to, -1);
      break;
    case 'last12':
      from = addMonths(startOfMonth(today), -11);
      to = addMonths(startOfMonth(today), 1);
      break;
    case 'custom': {
      const f = parseDate(q.from);
      const t = parseDate(q.to);
      from = f ? startOfDay(f) : addDays(today, -29);
      to = t ? addDays(startOfDay(t), 1) : addDays(today, 1);
      break;
    }
    default:
      from = startOfMonth(today);
      to = addMonths(from, 1);
  }

  if (from.getTime() > to.getTime()) {
    const tmp = from;
    from = startOfDay(to);
    to = addDays(startOfDay(tmp), 1);
  }
  if (from.getTime() === to.getTime()) to = addDays(to, 1);

  return { from, to, preset };
}
