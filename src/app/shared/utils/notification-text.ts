import { TranslateService } from '@ngx-translate/core';
import { localeOf } from '@core/i18n/locale';
import { AppNotification } from '@core/models/engagement';
import { formatDateTime, formatMad } from './display.utils';

/**
 * A notification's title and text in the visitor's language, from its `kind` and `data`
 * (`NOTIF_KIND.<kind>.TITLE` / `.MESSAGE`); the API's stored French text when the kind is unknown.
 */
export function notificationText(n: AppNotification, translate: TranslateService): { title: string; message: string } {
  const data = n.data ?? {};
  const locale = localeOf(translate.getCurrentLang());
  const params = {
    ...data,
    amount: typeof data['amount'] === 'number' ? formatMad(data['amount'], locale) : '',
    startAt: typeof data['startAt'] === 'string' ? formatDateTime(data['startAt'], locale, zone(data['timezone'])) : '',
  };
  const base = `NOTIF_KIND.${textKey(n.kind, data)}`;
  const title = translate.instant(`${base}.TITLE`, params) as string;
  if (title === `${base}.TITLE`) return { title: n.title, message: n.message };
  const message = translate.instant(`${base}.MESSAGE`, params) as string;
  return { title, message: message === `${base}.MESSAGE` ? n.message : message };
}

/** Where a click on a notification goes in the client area, if anywhere. */
export function notificationLink(n: AppNotification): { path: string[]; query?: Record<string, string> } | null {
  // What was reported may be hidden now, and it is not the person's own.
  if (!n.refId || n.kind === 'REPORT_DECIDED') return null;
  switch (n.refType) {
    case 'RESERVATION': return { path: ['/account/bookings', n.refId] };
    case 'ORDER': return { path: ['/account/orders', n.refId] };
    case 'POST': return { path: ['/account/posts'] };
    case 'TRIP': return { path: ['/community/travel', n.refId] };
    case 'DEPARTURE': return { path: ['/departures', n.refId] };
    case 'CONVERSATION':
      return n.data?.['conversationType'] === 'SUPPORT' || n.kind === 'SUPPORT_CONVERSATION_CLOSED'
        ? { path: ['/account/support'] }
        : { path: ['/account/messages'], query: { conversation: n.refId } };
    default: return null;
  }
}

/** The kinds with several texts: per answer of the staff, why a departure is cancelled, and a post hidden by reports or by staff, with their reason. */
function textKey(kind: string, data: Record<string, unknown>): string {
  if (kind === 'REPORT_DECIDED') return `REPORT_DECIDED_${data['outcome']}`;
  if (kind === 'CLIENT_DEPARTURE_CANCELLED') return `${kind}_${data['cause']}`;
  return kind === 'CLIENT_POST_HIDDEN' && !data['reason'] ? 'CLIENT_POST_HIDDEN_AUTOMATIC' : kind;
}

function zone(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}
