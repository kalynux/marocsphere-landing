import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../api/api-error';
import { ErrorReporter, reportBody, reportOf, safePath } from './error-report';

const ID = '64f0c2a19be3d1a2b3c4d5e6';

describe('error reports', () => {
  it('leaves out what is expected: a refusal, no network, a call that was stopped, a function that is off', () => {
    expect(reportOf(new ApiError('VALIDATION_ERROR', 'x', 400))).toBeNull();
    expect(reportOf(new HttpErrorResponse({ status: 0 }))).toBeNull();
    expect(reportOf(new DOMException('x', 'AbortError'))).toBeNull();
    expect(reportOf(new ApiError('ASSISTANT_DISABLED', 'x', 503))).toBeNull();
  });

  it('tells an API answer 500 with its reference, and a promise nobody caught', () => {
    expect(reportOf(new ApiError('SYSTEM_ERROR', 'x', 500, null, 'req-1'))).toMatchObject({ name: 'ApiError', message: 'SYSTEM_ERROR (500)', requestId: 'req-1' });
    expect(reportOf({ rejection: new TypeError('oops') })).toMatchObject({ name: 'TypeError', message: 'oops' });
  });

  it('never tells the text of a value thrown as it is', () => {
    expect(JSON.stringify(reportOf('someone@example.test'))).not.toContain('example');
  });

  it('takes the query, the fragment and the secret of a shared trip out of a path', () => {
    expect(safePath('/reset-password#token=abc')).toBe('/reset-password');
    expect(safePath('/trips/kJ8s-secret?x=1')).toBe('/trips/-');
    expect(safePath(`/account/itineraries/${ID}`)).toBe(`/account/itineraries/${ID}`);
    expect(safePath(`/products/${ID}`)).toBe(`/products/${ID}`);
  });

  it('cleans the addresses of a text, cuts to the limits and leaves out what is empty', () => {
    const body = reportBody('LANDING', {
      name: 'Error',
      message: 'Failed on https://www.marocsphere.com/trips/kJ8s-secret?key=1 today',
      stack: `Error\n    at a (https://www.marocsphere.com/main-AB12.js:10:2045)\n${'x'.repeat(20_000)}`,
      requestId: 'not a reference',
    });
    expect(body['message']).toBe('Failed on https://www.marocsphere.com/trips/- today');
    expect(body['stack']).toContain('(https://www.marocsphere.com/main-AB12.js:10:2045)');
    expect(body['stack'].length).toBe(16_000);
    expect(Object.keys(body)).toEqual(['app', 'name', 'message', 'stack']);
  });

  it('sends the same error once per page view, without the session, and nothing when it is not hosted', () => {
    const sent = vi.fn(() => Promise.reject(new Error('down')));
    vi.stubGlobal('fetch', sent);
    const reporter = new ErrorReporter('LANDING', 'https://api', true);
    reporter.report({ name: 'A', page: '/x' });
    reporter.report({ name: 'A', page: '/x' });
    reporter.report({ name: 'B', page: '/x' });
    reporter.report({ name: 'A', page: '/y' });
    new ErrorReporter('LANDING', 'https://api', false).report({ name: 'A', page: '/x' });
    expect(sent).toHaveBeenCalledTimes(3);
    expect(sent.mock.calls[0]).toEqual(['https://api/api/public/error-reports', expect.objectContaining({ credentials: 'omit' })]);
    vi.unstubAllGlobals();
  });
});
