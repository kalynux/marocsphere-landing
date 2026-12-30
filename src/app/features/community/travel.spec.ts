import { signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ClientGate } from '@core/auth/client-gate';
import { Session } from '@core/auth/session';
import { TravelGroup, TravelProposal } from '@core/models/travel-group';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { TravelGroupsService } from '@core/services/travel-groups.service';
import { TravelEditor } from '../client/travel/travel-editor';
import { TravelGroupPage } from './travel-group-page';
import { TravelPage } from './travel-page';
import { TravelPlan } from './travel-plan';

const group = (over: Partial<TravelGroup> = {}): TravelGroup => ({
  id: 'g1', title: 'Fès', description: null, city: 'Fès', startDate: '2027-03-14', endDate: '2027-03-16', places: 4, memberCount: 2, languages: ['fr'],
  interestGroupId: null, status: 'OPEN', past: false, organiser: null, mine: null, organisedByMe: false, unread: 0, changeToAccept: false, hiddenReason: null, createdAt: '2026-12-30T04:00:00Z', ...over,
});
const proposal = (over: Partial<TravelProposal> = {}): TravelProposal => ({
  id: 'p1', day: 1, kind: 'LANDMARK', refId: 'l1', title: 'Bou Inania', note: null, available: true, proposedBy: 'Amina B.', mine: false, votes: 1, voted: false, kept: false, ...over,
});

describe('the travel groups', () => {
  const groups = {
    list: vi.fn(), mine: vi.fn(), one: vi.fn(), ask: vi.fn(), acceptInvitation: vi.fn(), leave: vi.fn(), create: vi.fn(), update: vi.fn(),
    messages: vi.fn(), send: vi.fn(), members: vi.fn(), proposals: vi.fn(), vote: vi.fn(), keep: vi.fn(), acceptChange: vi.fn(),
  };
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
    groups.list.mockReturnValue(of({ items: [group()], meta: { total: 1, page: 1, limit: 24, pages: 1 } }));
    groups.one.mockReturnValue(of(group()));
    groups.messages.mockReturnValue(of([]));
    groups.proposals.mockReturnValue(of([proposal()]));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideTranslateService({ lang: 'en' }),
        { provide: Session, useValue: { isClient, status: signal('signed-out'), user: signal(null) } },
        { provide: PlatformService, useValue: { communityOff: signal(false) } },
        { provide: ClientGate, useValue: { allow, signedInOtherRole: () => false } },
        { provide: CommunityService, useValue: { groups: () => of([]) } },
        { provide: TravelGroupsService, useValue: groups },
      ],
    });
  });

  it('searches by city and dates, and links each group', async () => {
    await open(TravelPage, { city: 'Fès', from: '2027-03-01' });
    expect(groups.list).toHaveBeenLastCalledWith({ city: 'Fès', from: '2027-03-01', to: undefined, page: 1, limit: 24 });
    expect(page().querySelector('li a')?.getAttribute('href')).toBe('/community/travel/g1');
  });

  it('never asks for my groups for a visitor', async () => {
    await open(TravelPage, { scope: 'MINE' });
    expect(groups.mine).not.toHaveBeenCalled();
  });

  it('asks to join only from an adult', async () => {
    groups.ask.mockReturnValue(of(group({ mine: 'REQUESTED' })));
    await open(TravelGroupPage, { id: 'g1' });
    expect(button('TRAVEL.ASK').disabled).toBe(true);
    await isAdult();
    groups.one.mockReturnValue(of(group({ mine: 'REQUESTED' })));
    button('TRAVEL.ASK').click();
    await settle();
    expect(groups.ask).toHaveBeenCalledWith('g1', null);
    expect(page().textContent).toContain('TRAVEL.REQUEST_SENT');
  });

  it('sends a visitor to sign in, and asks nothing', async () => {
    allow.mockReturnValue(false);
    await open(TravelGroupPage, { id: 'g1' });
    await isAdult();
    button('TRAVEL.ASK').click();
    expect(groups.ask).not.toHaveBeenCalled();
  });

  it('says why a request is refused', async () => {
    groups.ask.mockReturnValue(throwError(() => new ApiError('TRIP_FULL', '', 409)));
    await open(TravelGroupPage, { id: 'g1' });
    await isAdult();
    button('TRAVEL.ASK').click();
    await settle();
    expect(page().querySelector('[role=alert]')?.textContent).toContain('TRAVEL.ERROR_FULL');
  });

  it('asks a member whether they still come once the trip changed', async () => {
    groups.one.mockReturnValue(of(group({ mine: 'MEMBER', changeToAccept: true })));
    groups.acceptChange.mockReturnValue(of(group({ mine: 'MEMBER' })));
    await open(TravelGroupPage, { id: 'g1' });
    groups.one.mockReturnValue(of(group({ mine: 'MEMBER' })));
    button('TRAVEL.STILL_COME').click();
    await settle();
    expect(groups.acceptChange).toHaveBeenCalledWith('g1');
    expect(button('TRAVEL.STILL_COME')).toBeUndefined();
  });

  it('shows the discussion to its members only', async () => {
    await open(TravelGroupPage, { id: 'g1' });
    expect(page().querySelector('app-travel-discussion')).toBeNull();
    expect(groups.messages).not.toHaveBeenCalled();
    groups.one.mockReturnValue(of(group({ mine: 'MEMBER' })));
    await open(TravelGroupPage, { id: 'g1' });
    expect(page().querySelector('app-travel-discussion form')).not.toBeNull();
  });

  it('can only be read once closed', async () => {
    groups.one.mockReturnValue(of(group({ mine: 'MEMBER', status: 'CLOSED' })));
    await open(TravelGroupPage, { id: 'g1' });
    expect(page().querySelector('app-travel-discussion form')).toBeNull();
  });

  it('votes, and leaves the choice to the organiser', async () => {
    groups.vote.mockReturnValue(of(proposal({ voted: true })));
    await open(TravelPlan, { group: group({ mine: 'MEMBER' }) });
    expect(page().querySelectorAll('section')).toHaveLength(4);
    expect(button('TRAVEL.KEEP')).toBeUndefined();
    page().querySelector<HTMLButtonElement>('button[aria-pressed]')!.click();
    expect(groups.vote).toHaveBeenCalledWith('g1', 'p1', true);
    await open(TravelPlan, { group: group({ mine: 'MEMBER', organisedByMe: true }) });
    expect(button('TRAVEL.KEEP')).toBeDefined();
  });

  it('refuses a trip of more than 30 days before sending it', async () => {
    const go = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    groups.create.mockReturnValue(of(group()));
    await open(TravelEditor);
    const type = async (index: number, value: string) => {
      const field = page().querySelectorAll<HTMLInputElement>('form input')[index];
      field.value = value;
      field.dispatchEvent(new Event('input'));
      await settle();
    };
    await type(0, 'Fès');
    await type(1, 'Fès');
    await type(2, '2027-03-01');
    await type(3, '2027-03-31');
    await isAdult();
    expect(button('TRAVEL.OPEN').disabled).toBe(true);
    await type(3, '2027-03-30');
    button('TRAVEL.OPEN').click();
    expect(groups.create).toHaveBeenCalledWith(expect.objectContaining({ city: 'Fès', endDate: '2027-03-30', places: 4, adult: true }));
    expect(go).toHaveBeenCalledWith(['/community/travel', 'g1'], { replaceUrl: true });
  });
});
