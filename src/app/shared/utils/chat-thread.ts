import { signal } from '@angular/core';
import { Observable } from 'rxjs';
import { Message } from '@core/models/engagement';
import { Query } from '@core/api/api';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';

const PAGE = 50;

/**
 * One conversation's messages, oldest first, as the API pages them: the newest page first,
 * `after=<last id>` to poll for new ones, `before=<first id>` to scroll back.
 */
export class ChatThread<M extends { id: string } = Message> {
  readonly messages = signal<M[]>([]);
  readonly loading = signal(false);
  readonly sending = signal(false);
  readonly hasOlder = signal(false);
  /** A translation key or a finished text (`app-form-error`). */
  readonly error = signal('');
  /** Nobody can write in it any more: support closed it, or the other person closed their account. */
  readonly closed = signal(false);
  private id: string | null = null;
  private polling = false;

  constructor(
    private readonly fetch: (id: string, query: Query) => Observable<M[]>,
    private readonly post: (id: string, body: string) => Observable<M>,
    private readonly texts: ErrorTexts,
  ) {}

  open(id: string): void {
    this.id = id;
    this.messages.set([]);
    this.error.set('');
    this.closed.set(false);
    this.loading.set(true);
    this.fetch(id, { limit: PAGE }).subscribe({
      next: (list) => {
        if (id !== this.id) return;
        this.messages.set(list);
        this.hasOlder.set(list.length === PAGE);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        if (id !== this.id) return;
        this.loading.set(false);
        this.error.set(this.texts.of(err, { NOT_FOUND: 'CHAT.NOT_FOUND' }));
      },
    });
  }

  /** New messages since the last one shown; quiet on failure (the next poll tries again). */
  poll(): void {
    const id = this.id;
    const last = this.messages().at(-1);
    if (!id || this.loading() || this.polling) return;
    this.polling = true;
    this.fetch(id, last ? { after: last.id, limit: PAGE } : { limit: PAGE }).subscribe({
      next: (list) => {
        this.polling = false;
        if (id !== this.id || list.length === 0) return;
        this.messages.update((current) => merge(current, list));
      },
      error: () => (this.polling = false),
    });
  }

  older(): void {
    const id = this.id;
    const first = this.messages()[0];
    if (!id || !first) return;
    this.fetch(id, { before: first.id, limit: PAGE }).subscribe({
      next: (list) => {
        if (id !== this.id) return;
        this.messages.update((current) => merge(list, current));
        this.hasOlder.set(list.length === PAGE);
      },
      error: (err: unknown) => this.error.set(this.texts.of(err)),
    });
  }

  /** Resolves true when sent, so the caller can clear the box. */
  send(text: string): Promise<boolean> {
    const id = this.id;
    const body = text.trim();
    if (!id || !body || this.sending()) return Promise.resolve(false);
    this.sending.set(true);
    this.error.set('');
    return new Promise((resolve) => {
      this.post(id, body).subscribe({
        next: (message) => {
          this.sending.set(false);
          this.messages.update((current) => merge(current, [message]));
          resolve(true);
        },
        error: (err: unknown) => {
          this.sending.set(false);
          const over = ['ACCOUNT_CLOSED', 'SUPPORT_CONVERSATION_CLOSED', 'TRIP_CLOSED'].includes(ApiError.from(err).code);
          if (over) this.closed.set(true);
          else this.error.set(this.texts.of(err, { NOT_FOUND: 'CHAT.NOT_FOUND' }));
          resolve(false);
        },
      });
    });
  }
}

function merge<M extends { id: string }>(a: M[], b: M[]): M[] {
  const seen = new Set(a.map((m) => m.id));
  return [...a, ...b.filter((m) => !seen.has(m.id))];
}
