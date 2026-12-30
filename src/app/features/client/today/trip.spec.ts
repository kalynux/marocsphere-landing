import { Order, Reservation } from '@core/models/commerce';
import { Departure } from '@core/models/departure';
import { Conversation } from '@core/models/engagement';
import { daysBetween, inMorocco, momentsAhead, todos } from './trip';

const now = new Date('2026-12-30T12:00:00Z');
const booking = (over: Partial<Reservation>) => ({ id: 'b1', status: 'CONFIRMED', title: 'Poterie', city: 'Safi', startAt: '2027-01-10T09:00:00Z', endAt: '2027-01-10T11:00:00Z', paymentDueBy: null, ...over }) as Reservation;
const departure = (over: Partial<Departure>, mine: Partial<NonNullable<Departure['mine']>> = {}) =>
  ({ id: 'd1', status: 'OPEN', title: 'Ateliers', city: 'Marrakech', startDate: '2027-01-08', startTime: '09:00', past: false, mine: { status: 'JOINED', askedToConfirm: false, reviewable: false, review: null, ...mine }, ...over }) as Departure;
const order = (over: Partial<Order>) => ({ id: 'o1', status: 'TO_SHIP', reference: 'MS-1', paymentDueBy: null, ...over }) as Order;

describe('the trip on the client’s home', () => {
  it('puts bookings and departures in one line, the nearest first', () => {
    expect(momentsAhead([booking({})], [departure({})], now).map((m) => m.key)).toEqual(['dd1', 'bb1']);
  });

  it('keeps out what is over, cancelled, left or not paid yet', () => {
    const none = [booking({ status: 'CANCELLED' }), booking({ status: 'PENDING_PAYMENT' }), booking({ endAt: '2026-12-30T11:00:00Z' })];
    expect(momentsAhead(none, [departure({ status: 'CANCELLED' }), departure({ past: true }), departure({}, { status: 'LEFT' })], now)).toEqual([]);
  });

  it('counts the days on the calendar of Morocco', () => {
    expect(daysBetween('2026-12-30', '2027-02-08')).toBe(40);
    expect(inMorocco(new Date('2026-12-30T23:30:00Z')).day).toBe('2026-12-31');
  });

  it('says what only the traveller can do, the nearest payment first and the review last', () => {
    const list = todos(
      [booking({ status: 'PENDING_PAYMENT', paymentDueBy: '2026-12-30T12:30:00Z' }), booking({ id: 'b2' })],
      [order({ status: 'AWAITING_PAYMENT', paymentDueBy: '2026-12-30T12:10:00Z' }), order({ id: 'o2' })],
      [departure({ past: true }, { reviewable: true }), departure({ id: 'd2' }, { askedToConfirm: true })],
      [{ id: 'c1', unread: 1, with: { name: 'Fatima' } }, { id: 'c2', unread: 0, with: { name: 'Hassan' } }] as Conversation[],
    );
    expect(list.map((t) => t.key)).toEqual(['oo1', 'bb1', 'cd2', 'mc1', 'rd1']);
    expect(list.map((t) => t.optional)).toEqual([false, false, false, false, true]);
  });
});
