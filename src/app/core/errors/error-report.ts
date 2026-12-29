import { HttpErrorResponse } from '@angular/common/http';
import { environment } from '@env/environment';
import { ApiError } from '../api/api-error';

/** The version of the image (`sha-1a2b3c4`), put in the bundle by the Dockerfile (`--define`). */
declare const APP_RELEASE: string | undefined;

export interface ErrorReport {
  name: string;
  message?: string;
  stack?: string;
  /** Its path only. */
  page?: string;
  requestId?: string;
}

/** The API refuses a longer text instead of cutting it (docs/client/error-reports.md). */
const LIMITS = { name: 100, message: 2000, stack: 16_000, page: 500 } as const;
/** An app that breaks in a loop says so once, not twenty times. */
const PER_PAGE_VIEW = 5;

/** What the team should know of an error; `null` for what is expected: a refusal, no network, a call the app stopped. */
export function reportOf(thrown: unknown): ErrorReport | null {
  const error = (thrown as { rejection?: unknown } | null)?.rejection ?? thrown;
  if (/^(Abort|Timeout)Error$/.test((error as { name?: string } | null)?.name ?? '')) return null;
  if (error instanceof HttpErrorResponse || error instanceof ApiError) {
    const e = ApiError.from(error);
    // `…_DISABLED` is a function turned off on purpose.
    if (e.status < 500 || e.code.endsWith('_DISABLED')) return null;
    return { name: 'ApiError', message: `${e.code} (${e.status})`, stack: e.stack, requestId: e.requestId ?? undefined };
  }
  if (error instanceof Error) {
    return { name: error.name || 'Error', message: error.message, stack: error.stack };
  }
  // The text of a value thrown as it is may hold anything: only its type is told.
  return { name: 'NotAnError', message: `A ${error === null ? 'null' : typeof error} was thrown` };
}

/**
 * A path without `?` and `#`, and without the secret of a shared trip: whoever has that address sees the trip.
 */
export function safePath(path: string): string {
  return path.replace(/[?#].*$/s, '').replace(/(\/(?:trips|itineraries)\/)(?![0-9a-f]{24}(?:\/|$))[^/]+/g, '$1-');
}

/** The addresses inside a text lose what `safePath` takes out of a path. */
function safeText(text: string): string {
  return text.replace(/(?:https?:\/\/|\/)[^\s"'()<>]+/g, (address) => {
    const place = /((?::\d+){1,2})$/.exec(address)?.[1] ?? '';
    const clean = safePath(address);
    return clean === address ? address : clean + (clean.endsWith(place) ? '' : place);
  });
}

/** The body the API takes: cut to its limits, empty texts left out. */
export function reportBody(app: 'LANDING' | 'LANDING_SERVER', report: ErrorReport): Record<string, string> {
  const release = typeof APP_RELEASE === 'undefined' ? '' : APP_RELEASE;
  const body = {
    app,
    name: report.name.slice(0, LIMITS.name).trim() || 'Error',
    message: safeText(report.message ?? '').slice(0, LIMITS.message),
    stack: safeText(report.stack ?? '').slice(0, LIMITS.stack),
    page: safePath(report.page ?? '').slice(0, LIMITS.page),
    requestId: code(report.requestId),
    release: code(release),
  };
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value));
}

const code = (text: string | undefined): string => (text && /^[A-Za-z0-9._-]{1,64}$/.test(text) ? text : '');

/** Sends each error once per page view, and never says that a report failed. */
export class ErrorReporter {
  private page = '';
  private readonly told = new Set<string>();

  constructor(
    private readonly app: 'LANDING' | 'LANDING_SERVER',
    private readonly origin: string,
    private readonly enabled: boolean,
  ) {}

  report(report: ErrorReport): void {
    if (!this.enabled) return;
    if (report.page !== this.page) {
      this.page = report.page ?? '';
      this.told.clear();
    }
    const key = `${report.name} ${report.message ?? ''}`;
    if (this.told.has(key) || this.told.size >= PER_PAGE_VIEW) return;
    this.told.add(key);
    void fetch(`${this.origin}/api/public/error-reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reportBody(this.app, report)),
      credentials: 'omit',
      keepalive: true,
    }).catch(() => undefined);
  }
}

/** A developer's own computer sends nothing. */
function hosted(): boolean {
  return environment.production && typeof location !== 'undefined' && !/^(localhost|127\.0\.0\.1|\[::1])$/.test(location.hostname);
}

let browserReporter: ErrorReporter | undefined;

/** For the browser: any unexpected error, from anywhere in the app. */
export function reportFromBrowser(error: unknown): void {
  const report = reportOf(error);
  if (report && navigator.onLine !== false) sendFromBrowser(report);
}

function sendFromBrowser(report: ErrorReport): void {
  browserReporter ??= new ErrorReporter('LANDING', environment.apiUrl, hosted());
  browserReporter.report({ ...report, page: safePath(location.pathname) });
}

/** What the browser blocks because of the Content-Security-Policy (docs/client/security-headers.md). Called before the app starts. */
export function reportBlockedAddresses(): void {
  document.addEventListener('securitypolicyviolation', (e) => {
    // A visitor's extension is no fault of the site.
    const extension = /^(chrome|moz|safari-web)-extension/;
    if (extension.test(e.sourceFile) || extension.test(e.blockedURI)) return;
    // Without its path: it may hold something personal.
    const blocked = URL.canParse(e.blockedURI) ? new URL(e.blockedURI).origin : e.blockedURI;
    sendFromBrowser({ name: 'ContentSecurityPolicyViolation', message: `${e.effectiveDirective} blocked ${blocked}` });
  });
}
