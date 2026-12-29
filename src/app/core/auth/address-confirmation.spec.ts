import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Account } from '../models/account';
import { AddressConfirmation } from './address-confirmation';
import { Session } from './session';

const account = (over: Partial<Account>) =>
  ({ id: 'u1', email: 'a@example.com', role: 'CLIENT', firstName: 'A', lastName: 'B', emailVerifiedAt: null, ...over }) as Account;

describe('AddressConfirmation', () => {
  let confirmation: AddressConfirmation;
  let session: Session;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslateService()] });
    confirmation = TestBed.inject(AddressConfirmation);
    session = TestBed.inject(Session);
    http = TestBed.inject(HttpTestingController);
  });

  const send = () => {
    confirmation.send();
    return http.expectOne((r) => r.url.endsWith('/api/account/email-verification'));
  };

  it('waits for a client without a confirmed address, never for staff', () => {
    expect(confirmation.waiting()).toBe(false);
    session.updated(account({}));
    expect(confirmation.waiting()).toBe(true);
    session.updated(account({ emailVerifiedAt: '2026-12-25T10:31:31.666Z' }));
    expect(confirmation.waiting()).toBe(false);
    session.updated(account({ role: 'SUPPORT' }));
    expect(confirmation.waiting()).toBe(false);
  });

  it('says that a new link left', () => {
    session.updated(account({}));
    send().flush({ success: true, data: { emailVerifiedAt: null } });
    expect(confirmation.state()).toBe('sent');
  });

  it('reads the account again when it was confirmed meanwhile', () => {
    session.updated(account({}));
    const time = '2026-12-25T10:31:31.666Z';
    send().flush({ success: true, data: { emailVerifiedAt: time } });
    http.expectOne((r) => r.url.endsWith('/api/account/me')).flush({ success: true, data: account({ emailVerifiedAt: time }) });
    expect(confirmation.waiting()).toBe(false);
  });

  it('tells apart an address that receives no mail', () => {
    session.updated(account({}));
    send().flush({ success: false, error: { code: 'EMAIL_UNDELIVERABLE', message: 'x' } }, { status: 409, statusText: 'x' });
    expect(confirmation.state()).toBe('undeliverable');
    send().flush({ success: false, error: { code: 'OTHER', message: 'x' } }, { status: 400, statusText: 'x' });
    expect(confirmation.state()).toBe('failed');
    expect(confirmation.error()).toBe('COMMON.ERROR_GENERIC');
  });
});
