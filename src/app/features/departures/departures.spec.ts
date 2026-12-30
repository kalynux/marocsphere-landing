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
import { PartnerSpaceService } from '@core/services/partner-space.service';
import { NextDepartures } from '@shared/components/departures/next-departures';
import { DeparturePage } from './departure-page';
import { DeparturesPage } from './departures-page';

const departure = (over: Partial<Departure> = {}): Departure => ({
  id: 'd1', host: { type: 'GUIDE', id: 'g1', name: 'Youssef B.', city: 'Marrakech', onSite: true }, artisan: null, status: 'OPEN', title: 'Vallée', description: 'Marche', city: 'Marrakech',
  meetingPoint: 'Place', startDate: '2999-03-14', startTime: '09:00', endDate: '2999-03-14', decideBy: '2999-03-10', minPeople: 4, maxPeople: 6, peopleCount: 3, pricePerPerson: 45000, currency: 'MAD',
  included: ['Guide'], programme: [{ day: 1, title: 'Marche', details: null }], languages: ['fr'], joinable: true, waitable: true, past: false, mine: null, cancelCause: null, cancelReason: null, createdAt: '2026-12-30T04:00:00Z', seller: null, paused: false, ...over,
});

describe('the departures', () => {
  const departures = { list: vi.fn(), mine: vi.fn(), one: vi.fn(), join: vi.fn(), leave: vi.fn(), stillComing: vi.fn(), review: vi.fn(), receipt: vi.fn() };
  const partners = { proposer: vi.fn() };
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
        { provide: PartnerSpaceService, useValue: partners },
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
    departures.one.mockReturnValue(of(departure({ status: 'CONFIRMED', peopleCount: 5, mine: { status: 'JOINED', people: 2, note: null, askedToConfirm: false, proposedBy: null, reviewable: false, review: null, hasReceipt: false } })));
    button('DEPARTURES.JOIN').click();
    await settle();
    expect(departures.join).toHaveBeenCalledWith('d1', 2, null, false, null, false);
    expect(page().textContent).toContain('DEPARTURES.YOU_LEAVE');
  });

  it('offers to wait when there is not enough room', async () => {
    departures.join.mockReturnValue(of(departure()));
    departures.one.mockReturnValue(of(departure({ status: 'CONFIRMED', peopleCount: 6, joinable: false })));
    await open(DeparturePage, { id: 'd1' });
    expect(page().textContent).toContain('DEPARTURES.WAIT_TEXT');
    await isAdult();
    departures.one.mockReturnValue(of(departure({ status: 'CONFIRMED', peopleCount: 6, joinable: false, mine: { status: 'WAITING', people: 1, note: null, askedToConfirm: false, proposedBy: null, reviewable: false, review: null, hasReceipt: false } })));
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();
    expect(departures.join).toHaveBeenCalledWith('d1', 1, null, true, null, false);
    expect(page().textContent).toContain('DEPARTURES.YOU_WAIT');
  });

  it('asks whether they still come', async () => {
    departures.stillComing.mockReturnValue(of(departure()));
    departures.one.mockReturnValue(of(departure({ status: 'CONFIRMED', mine: { status: 'JOINED', people: 1, note: null, askedToConfirm: true, proposedBy: null, reviewable: false, review: null, hasReceipt: false } })));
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
    departures.one.mockReturnValue(of(departure({ mine: { status: 'JOINED', people: 1, note: null, askedToConfirm: false, proposedBy: null, reviewable: false, review: null, hasReceipt: false } })));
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

  it('says who proposed it, sends their code, and shows the name only when asked to', async () => {
    isClient.set(true);
    partners.proposer.mockReturnValue(of({ code: 'HOTE-MARRAKECH-001', name: 'Riad Test', kind: 'HOST' }));
    departures.join.mockReturnValue(of(departure()));
    await open(DeparturePage, { id: 'd1', via: 'HOTE-MARRAKECH-001' });
    expect(page().textContent).toContain('NETWORK.PROPOSED_BY');
    await isAdult();
    button('DEPARTURES.JOIN').click();
    expect(departures.join).toHaveBeenCalledWith('d1', 1, null, false, 'HOTE-MARRAKECH-001', false);
  });

  it('stays the same with a code nobody has any more', async () => {
    partners.proposer.mockReturnValue(throwError(() => new ApiError('NOT_FOUND', 'No such code', 404)));
    await open(DeparturePage, { id: 'd1', via: 'OLD' });
    expect(page().textContent).toContain('Vallée');
    expect(page().textContent).not.toContain('NETWORK.PROPOSED_BY');
  });

  it('shows the agency, its receipt, and asks for a review with the price really paid', async () => {
    isClient.set(true);
    departures.receipt.mockReturnValue(of({ id: 'r1', number: 'AGE-1-00001', agencyName: 'Agence A', licenceNumber: '12', people: 2, pricePerPerson: 45000, total: 90000, lines: [{ role: 'PROPOSER', name: 'Riad Test', amount: 0, per: 'PERSON' }], issuedAt: '2026-12-30T04:00:00Z' }));
    departures.one.mockReturnValue(of(departure({ seller: { name: 'Agence A', licenceNumber: '12', licenceVerifiedOn: '2026-12-30' }, mine: { status: 'JOINED', people: 2, note: null, askedToConfirm: false, proposedBy: 'Riad Test', reviewable: true, review: null, hasReceipt: true } })));
    departures.review.mockReturnValue(of(departure()));
    await open(DeparturePage, { id: 'd1' });
    expect(page().textContent).toContain('NETWORK.PAY_AGENCY');
    expect(page().textContent).not.toContain('DEPARTURES.PAID_THERE');
    expect(page().textContent).toContain('AGE-1-00001');
    expect(button('NETWORK.REVIEW_SEND').disabled).toBe(true);
    page().querySelector<HTMLInputElement>('app-star-picker input[value="4"]')!.click();
    page().querySelectorAll<HTMLInputElement>('input[name=price]')[1].click();
    await settle();
    button('NETWORK.REVIEW_SEND').click();
    expect(departures.review).toHaveBeenCalledWith('d1', { rating: 4, text: null, priceAsShown: false, forProposer: false });
  });
});
