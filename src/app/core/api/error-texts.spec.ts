import { TestBed } from '@angular/core/testing';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { ApiError } from './api-error';
import { ErrorTexts } from './error-texts';

describe('ErrorTexts', () => {
  let texts: ErrorTexts;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', { COMMON: { ERROR_RATE_LIMITED: 'Try again in {{wait}}.', ERROR_REFERENCE: 'Error {{reference}}' } });
    translate.use('en');
    texts = TestBed.inject(ErrorTexts);
  });

  it('says how long to wait after a limit', () => {
    expect(texts.of(new ApiError('RATE_LIMITED', 'x', 429, { retryAfterSeconds: 240 }))).toBe('Try again in 4 minutes.');
  });

  it('lets the screen explain its own codes', () => {
    expect(texts.of(new ApiError('CONFLICT', 'x', 409), { CONFLICT: 'MY.KEY' })).toBe('MY.KEY');
    expect(texts.of(new ApiError('CONFLICT', 'x', 409))).toBe('COMMON.ERROR_CONFLICT');
  });

  it('gives the reference of a server error, never its message', () => {
    expect(texts.of(new ApiError('INTERNAL_SERVER_ERROR', 'secret', 500, null, 'req-9'))).toBe('Error req-9');
    expect(texts.of(new ApiError('SOMETHING_NEW', 'english text', 400))).toBe('COMMON.ERROR_GENERIC');
  });
});
