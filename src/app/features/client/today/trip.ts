import { Order, Reservation } from '@core/models/commerce';
import { Departure } from '@core/models/departure';
import { Conversation } from '@core/models/engagement';

/** Something the traveller is expected at: a booking or a group departure. */
export interface Moment {
  key: string;
  path: string[];
  title: string;
  city: string | null;
  /** The day and the hour in Morocco: `2027-02-08`, `09:00`. */
  day: string;
  time: string;
  booking?: Reservation;
  departure?: Departure;
}

/** One thing only the traveller can do. `by`: until when, an instant or a day. */
export interface Todo {
  key: string;
  path: string[];
  icon: string;
  label: string;
  params: Record<string, string>;
  by: string | null;
  /** Nothing is lost when it is left aside. */
  optional: boolean;
}

/** `2027-02-08 09:00` in Morocco. */
export function inMorocco(at: Date): { day: string; time: string } {
  const [day, time] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Casablanca', dateStyle: 'short', timeStyle: 'short' }).format(at).split(' ');
  return { day, time };
}

/** The days between two calendar days. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** What is ahead, or happening now, the nearest first. */
export function momentsAhead(bookings: Reservation[], departures: Departure[], now: Date): Moment[] {
  const booked = bookings
    .filter((b) => (b.status === 'CONFIRMED' || b.status === 'AWAITING_CONFIRMATION') && Date.parse(b.endAt) > now.getTime())
    .map((b) => ({ key: 'b' + b.id, path: ['/account/bookings', b.id], title: b.title, city: b.city, ...inMorocco(new Date(b.startAt)), booking: b }));
  const joined = departures
    .filter((d) => !d.past && d.status !== 'CANCELLED' && (d.mine?.status === 'JOINED' || d.mine?.status === 'WAITING'))
    .map((d) => ({ key: 'd' + d.id, path: ['/departures', d.id], title: d.title, city: d.city, day: d.startDate, time: d.startTime, departure: d }));
  return [...booked, ...joined].sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
}

/** What waits for the traveller, what has a deadline first. The cart is not in it: buying is never a task. */
export function todos(bookings: Reservation[], orders: Order[], departures: Departure[], conversations: Conversation[]): Todo[] {
  const todo = (key: string, path: string[], icon: string, label: string, name: string | null, by: string | null = null, optional = false): Todo =>
    ({ key, path, icon, label, params: { name: name ?? '' }, by, optional });
  const payments = [
    ...bookings.filter((b) => b.status === 'PENDING_PAYMENT').map((b) => todo('b' + b.id, ['/account/bookings', b.id], 'lucide:credit-card', 'TODAY.DO_PAY_BOOKING', b.title, b.paymentDueBy)),
    ...orders.filter((o) => o.status === 'AWAITING_PAYMENT').map((o) => todo('o' + o.id, ['/account/orders', o.id], 'lucide:credit-card', 'TODAY.DO_PAY_ORDER', o.reference, o.paymentDueBy)),
  ].sort((a, b) => (a.by ?? '9').localeCompare(b.by ?? '9'));
  return [
    ...payments,
    ...departures.filter((d) => !d.past && d.status !== 'CANCELLED' && d.mine?.status === 'JOINED' && d.mine.askedToConfirm).map((d) => todo('c' + d.id, ['/departures', d.id], 'lucide:calendar-check', 'TODAY.DO_CONFIRM', d.title, d.startDate)),
    ...orders.filter((o) => o.status === 'DELIVERY_FAILED').map((o) => todo('f' + o.id, ['/account/orders', o.id], 'lucide:package', 'TODAY.DO_DELIVERY', o.reference)),
    ...conversations.filter((c) => c.unread > 0).map((c) => todo('m' + c.id, ['/account/messages'], 'lucide:message-circle', c.with.name ? 'TODAY.DO_ANSWER' : 'TODAY.DO_ANSWER_CLOSED', c.with.name)),
    ...departures.filter((d) => d.mine?.reviewable && !d.mine.review).map((d) => todo('r' + d.id, ['/departures', d.id], 'lucide:star', 'TODAY.DO_REVIEW', d.title, null, true)),
  ];
}
