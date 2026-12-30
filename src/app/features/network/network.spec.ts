import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { Departure } from '@core/models/departure';
import { PartnerMe, SpaceDeparture } from '@core/models/network';
import { PartnerSpaceService } from '@core/services/partner-space.service';
import { hostMessage, messageKinds } from './host-messages';
import { JoinPage } from './join-page';
import { partnerTasks } from './partner-tasks';
import { PartnerSpacePage } from './partner-space-page';

const departure = (over: Partial<Departure> = {}): Departure => ({
  id: 'd1', host: { type: 'GUIDE', id: 'g1', name: 'Youssef B.', city: 'Marrakech', onSite: true }, artisan: null, status: 'OPEN', title: 'Une matinée', description: '', city: 'Marrakech',
  meetingPoint: 'Place', startDate: '2027-03-20', startTime: '09:30', endDate: '2027-03-20', decideBy: '2027-03-17', minPeople: 4, maxPeople: 8, peopleCount: 3, pricePerPerson: 37500, currency: 'MAD',
  included: [], programme: [], languages: ['fr'], joinable: true, waitable: true, past: false, mine: null, cancelCause: null, cancelReason: null, createdAt: '2026-12-30T04:00:00Z', seller: null, paused: false, ...over,
});
const space = (over: Partial<SpaceDeparture> = {}): SpaceDeparture => ({ departure: departure(), accepted: false, people: 0, travellers: [], shares: [], cancelledReceipts: [], reviews: [], ...over });
const me = (over: Partial<PartnerMe> = {}): PartnerMe => ({ name: 'Riad Test', city: 'Marrakech', kind: 'HOST', code: 'HOTE-MARRAKECH-001', licenceNumber: null, cooperativeId: null, departures: 1, people: 3, present: 0, ...over });

describe('the messages of a host', () => {
  it('say the price, the minimum and the link, in the language of the guest', () => {
    const fr = hostMessage('INVITE', 'fr', space(), 'Riad Test', 'https://x/d1');
    expect(fr).toContain('samedi 20 mars');
    expect(fr).toContain('375 MAD');
    expect(fr).toContain('garanti à partir de 4 personnes');
    expect(fr).toContain('https://x/d1');
    expect(hostMessage('INVITE', 'en', space(), 'Riad Test', 'l')).toContain('20 March');
  });

  it('tell the guest when the host is paid, and never otherwise', () => {
    expect(hostMessage('INVITE', 'fr', space(), 'R', 'l')).not.toContain('Je reçois');
    const paid = space({ shares: [{ role: 'PROPOSER', amount: 5000, per: 'PERSON', shown: true, paidOn: null }] });
    expect(hostMessage('INVITE', 'fr', paid, 'R', 'l')).toContain('Je reçois 50 MAD par personne');
  });

  it('never offer a departure that is full, cancelled or over', () => {
    expect(messageKinds(space({ departure: departure({ joinable: false }) }))).toEqual([]);
    expect(messageKinds(space({ departure: departure({ status: 'CANCELLED' }) }))).toEqual(['CANCELLED']);
    expect(messageKinds(space({ departure: departure({ status: 'CONFIRMED', past: true }) }))).toEqual(['AFTER']);
  });
});

describe('what waits for a partner', () => {
  const kinds = (kind: PartnerMe['kind'], day: string, ...all: SpaceDeparture[]) => partnerTasks(me({ kind }), all, day).map((t) => t.kind);
  const seat = (over = {}) => ({ seatId: 's1', name: 'Amina', people: 2, status: 'JOINED' as const, present: null, receipt: null, ...over });

  it('is to find people, or to tell the news, for who proposes', () => {
    expect(partnerTasks(me(), [space()], '2027-03-01')).toMatchObject([{ kind: 'SHARE_SHORT', count: 1, date: '2027-03-17' }]);
    expect(kinds('HOST', '2027-03-01', space({ departure: departure({ status: 'CANCELLED' }), people: 2 }))).toEqual(['TELL_CANCELLED']);
    expect(kinds('HOST', '2027-03-01', space({ departure: departure({ paused: true }) }))).toEqual([]);
  });

  it('is to agree, then who came, the receipt and the shares for the agency', () => {
    const left = departure({ status: 'CONFIRMED' });
    expect(kinds('AGENCY', '2027-03-01', space())).toEqual(['ACCEPT']);
    const shares = [{ role: 'GUIDE' as const, amount: 80000, per: 'GROUP' as const, shown: true, paidOn: null }];
    expect(kinds('AGENCY', '2027-03-20', space({ departure: left, accepted: true, shares, travellers: [seat(), seat({ present: 2 })] }))).toEqual(['PRESENCE', 'RECEIPT', 'PAY']);
    expect(kinds('ANIMATOR', '2027-03-20', space({ departure: left, shares, travellers: [seat({ present: 2 })] }))).toEqual([]);
    expect(kinds('COOPERATIVE', '2027-03-01', space({ departure: left, people: 3 }))).toEqual(['WELCOME']);
  });
});

describe('the page "Work with us"', () => {
  it('writes to the team for a host, and sends a guide to open an account', async () => {
    const apply = vi.fn().mockReturnValue(of(null));
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideTranslateService({ lang: 'en' }), { provide: PartnerSpaceService, useValue: { apply } }] });
    const fixture = TestBed.createComponent(JoinPage);
    const root = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('as', 'HOST');
    fixture.detectChanges();
    await fixture.whenStable();
    const [name, city, contact] = root.querySelectorAll('input');
    name.value = ' Riad Test ';
    city.value = 'Marrakech';
    contact.value = 'riad@test.ma';
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(apply).toHaveBeenCalledWith({ kind: 'HOST', name: 'Riad Test', city: 'Marrakech', contact: 'riad@test.ma', licenceNumber: null, message: null });
    fixture.componentRef.setInput('as', 'GUIDE');
    fixture.detectChanges();
    expect(root.querySelector('a')!.getAttribute('href')).toBe('/sign-up?role=GUIDE');
  });
});

describe('the private page of a partner', () => {
  const service = { me: vi.fn(), departures: vi.fn(), accept: vi.fn(), presence: vi.fn(), receipt: vi.fn(), cancelReceipt: vi.fn(), paid: vi.fn(), report: vi.fn() };
  let fixture: ComponentFixture<PartnerSpacePage>;
  const page = () => fixture.nativeElement as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const open = async () => {
    fixture = TestBed.createComponent(PartnerSpacePage);
    await settle();
  };
  const button = (text: string) => [...page().querySelectorAll('button')].find((b) => b.textContent?.includes(text));

  beforeEach(() => {
    vi.resetAllMocks();
    window.location.hash = '#key=secret';
    service.me.mockReturnValue(of(me()));
    service.departures.mockReturnValue(of([space()]));
    TestBed.configureTestingModule({ providers: [provideTranslateService({ lang: 'en' }), { provide: PartnerSpaceService, useValue: service }] });
  });
  afterEach(() => {
    window.location.hash = '';
  });

  it('gives a host their link and hides the names not shared', async () => {
    service.departures.mockReturnValue(of([space({ people: 2, travellers: [{ seatId: 's1', name: null, people: 2, status: 'JOINED', present: null, receipt: null }] })]));
    await open();
    expect(service.me).toHaveBeenCalledWith('secret');
    expect(page().textContent).toContain('/departures/d1?via=HOTE-MARRAKECH-001');
    expect(page().textContent).toContain('NETWORK.NAMES_HIDDEN');
    const link = page().querySelector<HTMLAnchorElement>('a[href^="https://wa.me/"]')!;
    expect(link.href).not.toContain('secret');
  });

  it('lets the agency agree, then give a receipt on the day', async () => {
    service.me.mockReturnValue(of(me({ kind: 'AGENCY' })));
    service.accept.mockReturnValue(of(space()));
    await open();
    expect(button('NETWORK.RECEIPT_FOR')).toBeUndefined();
    button('NETWORK.ACCEPT')!.click();
    expect(service.accept).toHaveBeenCalledWith('secret', 'd1');

    service.receipt.mockReturnValue(of(space()));
    service.departures.mockReturnValue(of([space({ accepted: true, departure: departure({ status: 'CONFIRMED', startDate: '2020-01-01' }), travellers: [{ seatId: 's1', name: 'Amina T.', people: 2, status: 'JOINED', present: null, receipt: null }] })]));
    await open();
    button('NETWORK.RECEIPT_FOR')!.click();
    expect(service.receipt).toHaveBeenCalledWith('secret', 'd1', 's1', 2);
  });

  it('lets an animator note who came, never take money', async () => {
    service.me.mockReturnValue(of(me({ kind: 'ANIMATOR' })));
    service.departures.mockReturnValue(of([space({ accepted: true, departure: departure({ status: 'CONFIRMED', startDate: '2020-01-01' }), travellers: [{ seatId: 's1', name: 'Amina', people: 2, status: 'JOINED', present: null, receipt: null }] })]));
    await open();
    expect(page().querySelector('select')).not.toBeNull();
    expect(button('NETWORK.RECEIPT_FOR')).toBeUndefined();
  });

  it('says that an old link does not work', async () => {
    service.me.mockReturnValue(throwError(() => new ApiError('NETWORK_KEY_INVALID', 'no', 403)));
    await open();
    expect(page().textContent).toContain('NETWORK.LINK_REFUSED');
  });
});
