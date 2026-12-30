import { signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ClientGate } from '@core/auth/client-gate';
import { Session } from '@core/auth/session';
import { Departure } from '@core/models/departure';
import { CurrencyService } from '@core/services/currency.service';
import { DeparturesService } from '@core/services/departures.service';
import { NextDepartures } from '@shared/components/departures/next-departures';
import { DeparturePage } from './departure-page';
import { DeparturesPage } from './departures-page';

const departure = (over: Partial<Departure> = {}): Departure => ({
  id: 'd1', host: { type: 'GUIDE', id: 'g1', name: 'Youssef B.', city: 'Marrakech', onSite: true }, artisan: null, status: 'OPEN', title: 'Vallée', description: 'Marche', city: 'Marrakech',
  meetingPoint: 'Place', startDate: '2999-03-14', startTime: '09:00', endDate: '2999-03-14', decideBy: '2999-03-10', minPeople: 4, maxPeople: 6, peopleCount: 3, pricePerPerson: 45000, currency: 'MAD',
  included: ['Guide'], programme: [{ day: 1, title: 'Marche', details: null }], languages: ['fr'], joinable: true, waitable: true, past: false, mine: null, cancelCause: null, cancelReason: null, createdAt: '2026-12-30T04:00:00Z', ...over,
});

describe('the departures', () => {
  const departures = { list: vi.fn(), mine: vi.fn(), one: vi.fn(), join: vi.fn(), leave: vi.fn(), stillComing: vi.fn() };
  const allow = vi.fn();
  const isClient = signal(false);
  let fixture: ComponentFixture<unknown>;
  const page = () => fixture.nativeElement as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const open = async (component: Type<unknown>, inputs: Record<string, unknown> = {}) => {
    fixture = TestBed.createComponent(component);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await settle();
  };
  const button = (text: string) => [...page().querySelectorAll('button')].find((b) => b.textContent?.includes(text))!;
  const isAdult = async () => {
    page().querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
    await settle();
  };

  beforeEach(() => {
    vi.resetAllMocks();
    isClient.set(false);
    allow.mockReturnValue(true);
    departures.list.mockReturnValue(of({ items: [departure()], meta: { total: 1, page: 1, limit: 24, pages: 1 } }));
    departures.one.mockReturnValue(of(departure()));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideTranslateService({ lang: 'en' }),
        { provide: Session, useValue: { isClient, status: signal('signed-out'), user: signal(null) } },
        { provide: ClientGate, useValue: { allow, signedInOtherRole: () => false } },
        { provide: CurrencyService, useValue: { convert: () => '', shown: signal(0) } },
        { provide: DeparturesService, useValue: departures },
      ],
    });
  });

  it('searches, and links each departure', async () => {
    await open(DeparturesPage, { city: 'Fès', scope: 'MINE' });
    expect(departures.mine).not.toHaveBeenCalled();
    expect(departures.list).toHaveBeenLastCalledWith({ city: 'Fès', from: undefined, to: undefined, page: 1, limit: 24 });
    expect(page().querySelector('li a')?.getAttribute('href')).toBe('/departures/d1');
  });

  it('joins only an adult', async () => {
    departures.join.mockReturnValue(of(departure()));
    await open(DeparturePage, { id: 'd1' });
    expect(page().querySelectorAll('option')).toHaveLength(6);
    expect(button('DEPARTURES.JOIN').disabled).toBe(true);
    await isAdult();
    const choice = page().querySelector('select')!;
    choice.value = '2';
    choice.dispatchEvent(new Event('change'));
    departures.one.mockReturnValue(of(departure({ status: 'CONFIRMED', peopleCount: 5, mine: { status: 'JOINED', people: 2, note: null, askedToConfirm: false } })));
    button('DEPARTURES.JOIN').click();
    await settle();
    expect(departures.join).toHaveBeenCalledWith('d1', 2, null, false);
    expect(page().textContent).toContain('DEPARTURES.YOU_LEAVE');
  });

  it('offers to wait when there is not enough room', async () => {
    departures.join.mockReturnValue(of(departure()));
    departures.one.mockReturnValue(of(departure({ status: 'CONFIRMED', peopleCount: 6, joinable: false })));
    await open(DeparturePage, { id: 'd1' });
    expect(page().textContent).toContain('DEPARTURES.WAIT_TEXT');
    await isAdult();
    departures.one.mockReturnValue(of(departure({ status: 'CONFIRMED', peopleCount: 6, joinable: false, mine: { status: 'WAITING', people: 1, note: null, askedToConfirm: false } })));
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();
    expect(departures.join).toHaveBeenCalledWith('d1', 1, null, true);
    expect(page().textContent).toContain('DEPARTURES.YOU_WAIT');
  });

  it('asks whether they still come', async () => {
    departures.stillComing.mockReturnValue(of(departure()));
    departures.one.mockReturnValue(of(departure({ status: 'CONFIRMED', mine: { status: 'JOINED', people: 1, note: null, askedToConfirm: true } })));
    await open(DeparturePage, { id: 'd1' });
    button('DEPARTURES.I_COME').click();
    expect(departures.stillComing).toHaveBeenCalledWith('d1');
  });

  it('sends a visitor to sign in', async () => {
    allow.mockReturnValue(false);
    await open(DeparturePage, { id: 'd1' });
    await isAdult();
    button('DEPARTURES.JOIN').click();
    expect(departures.join).not.toHaveBeenCalled();
  });

  it('says why joining is refused', async () => {
    departures.join.mockReturnValue(throwError(() => new ApiError('DEPARTURE_FULL', '', 409)));
    await open(DeparturePage, { id: 'd1' });
    await isAdult();
    button('DEPARTURES.JOIN').click();
    await settle();
    expect(page().querySelector('[role=alert]')?.textContent).toContain('DEPARTURES.ERROR_FULL');
  });

  it('gives the places back only after a yes', async () => {
    departures.leave.mockReturnValue(of(null));
    departures.one.mockReturnValue(of(departure({ mine: { status: 'JOINED', people: 1, note: null, askedToConfirm: false } })));
    await open(DeparturePage, { id: 'd1' });
    button('DEPARTURES.LEAVE').click();
    await settle();
    expect(departures.leave).not.toHaveBeenCalled();
    [...page().querySelectorAll<HTMLButtonElement>('app-confirm-dialog button')].find((b) => b.textContent?.includes('DEPARTURES.LEAVE'))!.click();
    expect(departures.leave).toHaveBeenCalledWith('d1');
  });

  it('says why it is cancelled', async () => {
    departures.one.mockReturnValue(of(departure({ status: 'CANCELLED', cancelCause: 'HOST', cancelReason: 'Malade', joinable: false, waitable: false })));
    await open(DeparturePage, { id: 'd1' });
    expect(page().textContent).toContain('DEPARTURES.CAUSE_HOST');
    expect(page().textContent).toContain('Malade');
    expect(page().querySelector('form')).toBeNull();
  });

  it('shows nothing at a guide who has none', async () => {
    departures.list.mockReturnValue(of({ items: [], meta: { total: 0, page: 1, limit: 12, pages: 0 } }));
    await open(NextDepartures, { guideId: 'g1' });
    expect(departures.list).toHaveBeenCalledWith({ guideId: 'g1', cooperativeId: undefined, page: 1, limit: 12 });
    expect(page().querySelector('section')).toBeNull();
  });
});
