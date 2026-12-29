import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { SignInForm } from './sign-in-form';

describe('SignInForm', () => {
  function setup() {
    TestBed.configureTestingModule({
      imports: [SignInForm],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService()],
    });
    const fixture = TestBed.createComponent(SignInForm);
    const form = fixture.componentInstance;
    form.form.setValue({ email: 'a@example.com', password: 'whatever' });
    return { fixture, form, http: TestBed.inject(HttpTestingController) };
  }

  const login = (http: HttpTestingController) => http.expectOne((r) => r.url.endsWith('/api/auth/login'));
  const refuse = (code: string, status: number, details?: object) =>
    [{ success: false, error: { code, message: 'x', details } }, { status, statusText: 'x' }] as const;

  it('sends once on a double click', () => {
    const { form, http } = setup();
    form.send();
    form.send();
    login(http).flush(...refuse('AUTH_INVALID_CREDENTIALS', 401));
    expect(form.error()).toBe('LOGIN.ERROR_INVALID_CREDENTIALS');
  });

  it('closes the button for the wait of a 429, and opens it for another address', () => {
    const { form, http } = setup();
    form.send();
    login(http).flush(...refuse('RATE_LIMITED', 429, { retryAfterSeconds: 60 }));
    expect(form.lock.locked()).toBe(true);
    form.send();
    http.expectNone((r) => r.url.endsWith('/api/auth/login'));
    form.form.controls.email.setValue('b@example.com');
    expect(form.lock.locked()).toBe(false);
  });

  it('calls nothing for an empty form', () => {
    const { form, http } = setup();
    form.form.setValue({ email: '', password: '' });
    form.send();
    http.expectNone((r) => r.url.endsWith('/api/auth/login'));
  });
});
