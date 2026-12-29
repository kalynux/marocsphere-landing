import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, catchError, firstValueFrom, map, of, tap } from 'rxjs';
import { Api } from '../api/api';
import { ApiError } from '../api/api-error';
import { Account, RegisterRequest, Role, SessionAnswer } from '../models/account';
import { environment } from '@env/environment';

/** Where each role works after signing in (D-36). */
export function dashboardUrl(role: Role): string {
  switch (role) {
    case 'CLIENT':
      return '/account';
    case 'ARTISAN':
    case 'GUIDE':
      return environment.partnerDashUrl;
    default:
      return environment.adminDashUrl;
  }
}

/** True for a URL of another app (a dashboard), which the router cannot open. */
export function isExternal(url: string): boolean {
  return /^https?:\/\//.test(url);
}

/**
 * Who is signed in. The session itself is an httpOnly cookie the page cannot read (D-40), so
 * the truth is `GET /api/account/me`: asked once in the browser, then kept in step by login,
 * logout and any `401`. The SSR server never knows the visitor: it renders the signed-out view,
 * and the browser takes over after hydration.
 */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly api = inject(Api);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** `null` while unknown or signed out; see {@link status}. */
  readonly user = signal<Account | null>(null);
  readonly status = signal<'unknown' | 'signed-in' | 'signed-out'>('unknown');
  /** Goes up each time a `401` ends a session that was open: the app then shows the sign-in. */
  readonly expirations = signal(0);
  readonly isClient = computed(() => this.user()?.role === 'CLIENT');
  readonly displayName = computed(() => {
    const u = this.user();
    return u ? `${u.firstName} ${u.lastName}`.trim() : '';
  });

  private loading: Promise<Account | null> | null = null;

  /** Resolves once the session is known. On the server it is always "signed out". */
  ready(): Promise<Account | null> {
    if (!this.browser) return Promise.resolve(null);
    if (this.status() !== 'unknown') return Promise.resolve(this.user());
    this.loading ??= firstValueFrom(this.api.get<Account>('/account/me'))
      .then((account) => this.set(account))
      .catch((e: unknown) => {
        // A network failure is not "signed out", but there is nothing better to show.
        if (!(ApiError.from(e).isUnauthorized)) console.warn('Session check failed', e);
        return this.set(null);
      })
      .finally(() => (this.loading = null));
    return this.loading;
  }

  /** Asks the server again who is signed in, without forgetting them meanwhile. */
  refresh(): Observable<Account | null> {
    return this.api.get<Account>('/account/me').pipe(
      map((account) => this.set(account)),
      catchError((e: unknown) => of(ApiError.from(e).isUnauthorized ? this.set(null) : this.user())),
    );
  }

  login(email: string, password: string): Observable<Account> {
    return this.api
      .post<SessionAnswer>('/auth/login', { email, password })
      .pipe(map((answer) => this.set(answer.user)!));
  }

  /** Sign-up signs the user in (D-50). */
  register(request: RegisterRequest): Observable<Account> {
    return this.api
      .post<SessionAnswer>('/auth/register', request)
      .pipe(map((answer) => this.set(answer.user)!));
  }

  logout(): Observable<null> {
    return this.api.post<null>('/auth/logout').pipe(tap({ next: () => this.set(null), error: () => this.set(null) }));
  }

  /** Called on any `401`: the cookie is gone, expired or revoked. */
  ended(): void {
    if (this.status() !== 'signed-in') return;
    this.set(null);
    this.expirations.update((n) => n + 1);
  }

  /** The account a change answered with (name, address): shown everywhere at once. */
  updated(account: Account): void {
    this.set(account);
  }

  private set(account: Account | null): Account | null {
    this.user.set(account);
    this.status.set(account ? 'signed-in' : 'signed-out');
    return account;
  }
}
