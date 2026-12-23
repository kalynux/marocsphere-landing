import { TranslateService } from '@ngx-translate/core';
import { AppNotification } from '@core/models/engagement';
import { notificationLink, notificationText } from './notification-text';

function notification(over: Partial<AppNotification>): AppNotification {
  return {
    id: 'n1',
    kind: 'CLIENT_BOOKING_CONFIRMED',
    category: 'BOOKING',
    title: 'Réservation confirmée',
    message: 'Texte stocké',
    data: { reference: 'R-1' },
    refType: 'RESERVATION',
    refId: 'r1',
    read: false,
    readAt: null,
    createdAt: '2027-01-01T10:00:00Z',
    ...over,
  } as AppNotification;
}

/** Knows one kind; answers the key itself for any other, as ngx-translate does. */
const translate = {
  instant: (key: string, params?: Record<string, unknown>) =>
    key === 'NOTIF_KIND.CLIENT_BOOKING_CONFIRMED.TITLE'
      ? 'Booking confirmed'
      : key === 'NOTIF_KIND.CLIENT_BOOKING_CONFIRMED.MESSAGE'
        ? `Booking ${params?.['reference']} is confirmed`
        : key,
} as unknown as TranslateService;

describe('notificationText', () => {
  it('translates a known kind with its data', () => {
    expect(notificationText(notification({}), translate)).toEqual({ title: 'Booking confirmed', message: 'Booking R-1 is confirmed' });
  });

  it('falls back on the stored text for an unknown kind', () => {
    expect(notificationText(notification({ kind: 'SOMETHING_NEW' }), translate)).toEqual({ title: 'Réservation confirmée', message: 'Texte stocké' });
  });
});

describe('notificationLink', () => {
  it('opens the booking, the order or the conversation', () => {
    expect(notificationLink(notification({}))).toEqual({ path: ['/account/bookings', 'r1'] });
    expect(notificationLink(notification({ refType: 'ORDER', refId: 'o1' }))).toEqual({ path: ['/account/orders', 'o1'] });
    expect(notificationLink(notification({ refType: 'CONVERSATION', refId: 'c1', data: { conversationType: 'DIRECT' } }))).toEqual({
      path: ['/account/messages'],
      query: { conversation: 'c1' },
    });
  });

  it('sends support conversations to the support chat', () => {
    expect(notificationLink(notification({ refType: 'CONVERSATION', refId: 'c1', data: { conversationType: 'SUPPORT' } }))).toEqual({ path: ['/account/support'] });
    expect(notificationLink(notification({ kind: 'SUPPORT_CONVERSATION_CLOSED', refType: 'CONVERSATION', refId: 'c1', data: null }))).toEqual({ path: ['/account/support'] });
  });

  it('has no link without a reference', () => {
    expect(notificationLink(notification({ refId: null }))).toBeNull();
    expect(notificationLink(notification({ refType: 'PAYOUT' }))).toBeNull();
  });
});
