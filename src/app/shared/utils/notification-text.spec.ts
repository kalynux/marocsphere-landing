import { TestBed } from '@angular/core/testing';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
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
  getCurrentLang: () => 'en',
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

const base: AppNotification = {
  id: 'n1', kind: 'CLIENT_BOOKING_REMINDER', category: 'RESERVATION', title: 'Titre', message: 'Texte',
  data: { title: 'La médina', startAt: '2026-07-14T09:00:00Z', timezone: 'UTC' },
  refType: 'RESERVATION', refId: 'b1', read: false, readAt: null, createdAt: '',
};

describe('the values and the answers of a notification', () => {
  let translate: TranslateService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', {
      NOTIF_KIND: {
        CLIENT_BOOKING_REMINDER: { TITLE: 'Soon', MESSAGE: '“{{title}}” starts on {{startAt}}.' },
        CLIENT_ORDER_REFUNDED: { TITLE: 'Refund', MESSAGE: '{{amount}}' },
        CLIENT_POST_HIDDEN: { TITLE: 'Hidden', MESSAGE: 'Our team wrote: {{reason}}' },
        CLIENT_POST_HIDDEN_AUTOMATIC: { TITLE: 'Hidden', MESSAGE: 'We are looking.' },
        REPORT_DECIDED_ACTION_TAKEN: { TITLE: 'Done', MESSAGE: 'We acted.' },
        REPORT_DECIDED_NO_PROBLEM_FOUND: { TITLE: 'Read', MESSAGE: 'No problem.' },
      },
    });
    translate.use('en');
  });

  it('writes the time and the amounts of the data in words', () => {
    expect(notificationText(base, translate).message).toContain('14 Jul 2026');
    expect(notificationText({ ...base, kind: 'CLIENT_ORDER_REFUNDED', data: { amount: 45000 } }, translate).message).toBe('450 MAD');
  });

  it('has one text per answer to a report, and opens nothing', () => {
    const decided = { ...base, kind: 'REPORT_DECIDED', refType: 'ARTISAN', data: { outcome: 'NO_PROBLEM_FOUND' } };
    expect(notificationText(decided, translate).message).toBe('No problem.');
    expect(notificationLink(decided)).toBeNull();
    expect(notificationLink({ ...decided, refType: 'ORDER' })).toBeNull();
  });

  it('says why a post is hidden, or that staff are looking, and opens my posts', () => {
    const hidden = { ...base, kind: 'CLIENT_POST_HIDDEN', refType: 'POST', refId: 'p1', data: { postId: 'p1', automatic: false, reason: 'A child’s face' } };
    expect(notificationText(hidden, translate).message).toBe('Our team wrote: A child’s face');
    expect(notificationText({ ...hidden, data: { postId: 'p1', automatic: true } }, translate).message).toBe('We are looking.');
    expect(notificationLink(hidden)).toEqual({ path: ['/account/posts'] });
  });

  it('falls back on the text of the API for a kind it does not know', () => {
    expect(notificationText({ ...base, kind: 'NEW_KIND' }, translate)).toEqual({ title: 'Titre', message: 'Texte' });
  });
});
