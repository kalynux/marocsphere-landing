import { TranslateService } from '@ngx-translate/core';
import { AppNotification } from '@core/models/engagement';

/**
 * A notification's title and text in the visitor's language, from its `kind` and `data`
 * (`NOTIF_KIND.<kind>.TITLE` / `.MESSAGE`); the API's stored French text when the kind is unknown.
 */
export function notificationText(n: AppNotification, translate: TranslateService): { title: string; message: string } {
  const params = { ...(n.data ?? {}) } as Record<string, unknown>;
  const base = `NOTIF_KIND.${n.kind}`;
  const title = translate.instant(`${base}.TITLE`, params) as string;
  if (title === `${base}.TITLE`) return { title: n.title, message: n.message };
  const message = translate.instant(`${base}.MESSAGE`, params) as string;
  return { title, message: message === `${base}.MESSAGE` ? n.message : message };
}

/** Where a click on a notification goes in the client area, if anywhere. */
export function notificationLink(n: AppNotification): { path: string[]; query?: Record<string, string> } | null {
  if (!n.refId) return null;
  switch (n.refType) {
    case 'RESERVATION': return { path: ['/account/bookings', n.refId] };
    case 'ORDER': return { path: ['/account/orders', n.refId] };
    case 'CONVERSATION':
      return n.data?.['conversationType'] === 'SUPPORT' || n.kind === 'SUPPORT_CONVERSATION_CLOSED'
        ? { path: ['/account/support'] }
        : { path: ['/account/messages'], query: { conversation: n.refId } };
    default: return null;
  }
}
