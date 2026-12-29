import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PlatformService, isTestSite } from './platform.service';

describe('isTestSite', () => {
  it('is true while payments or shipping are simulated', () => {
    expect(isTestSite(['PAYMENTS', 'SHIPPING', 'ASSISTANT', 'EXCHANGE_RATES'])).toBe(true);
    expect(isTestSite(['SHIPPING'])).toBe(true);
    expect(isTestSite(['PAYMENTS'])).toBe(true);
  });

  it('is false when no money or parcel is simulated', () => {
    expect(isTestSite([])).toBe(false);
    expect(isTestSite(['ASSISTANT', 'EXCHANGE_RATES'])).toBe(false);
  });
});

describe('PlatformService', () => {
  function start() {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(PlatformService);
    const request = TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/api/public/platform'));
    return { service, request };
  }

  it('says that the assistant is off, and ignores a name it does not know', () => {
    const { service, request } = start();
    expect(service.known()).toBe(false);
    request.flush({ success: true, data: { environment: 'production', simulated: [], disabled: ['ASSISTANT', 'SOMETHING_NEW'] } });
    expect(service.known()).toBe(true);
    expect(service.assistantOff()).toBe(true);
    expect(service.testSite()).toBe(false);
  });

  it('shows everything as usual when the call fails', () => {
    const { service, request } = start();
    request.flush(null, { status: 503, statusText: 'down' });
    expect(service.known()).toBe(true);
    expect(service.assistantOff()).toBe(false);
    expect(service.testSite()).toBe(false);
  });
});
