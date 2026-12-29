import { signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ClientGate } from '@core/auth/client-gate';
import { Session } from '@core/auth/session';
import { Group } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { GroupPage } from './group-page';
import { GroupsPage } from './groups-page';

const group = (slug: string, over: Partial<Group> = {}): Group => ({
  id: `id-${slug}`, slug, name: { fr: `${slug} fr`, en: `${slug} en`, ar: `${slug} ar` }, description: { fr: 'd', en: 'd', ar: 'd' },
  cover: null, memberCount: 2, postCount: 1, joined: false, ...over,
});

describe('the groups', () => {
  const community = { groups: vi.fn(), group: vi.fn(), posts: vi.fn(), setMembership: vi.fn() };
  const allow = vi.fn();
  const isClient = signal(false);
  let fixture: ComponentFixture<unknown>;
  const page = () => fixture.nativeElement as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const open = async (component: Type<unknown>, slug?: string) => {
    fixture = TestBed.createComponent(component);
    if (slug) fixture.componentRef.setInput('slug', slug);
    await settle();
  };
  const join = () => page().querySelector<HTMLButtonElement>('app-join-button button')!;

  beforeEach(() => {
    vi.resetAllMocks();
    allow.mockReturnValue(true);
    isClient.set(false);
    community.groups.mockReturnValue(of([group('hiking'), group('food', { joined: true })]));
    community.group.mockReturnValue(of(group('hiking')));
    community.posts.mockReturnValue(of({ items: [], meta: { total: 0, page: 1, limit: 20, pages: 0 } }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideTranslateService({ lang: 'en' }),
        { provide: Session, useValue: { isClient, status: signal('signed-out'), user: signal(null) } },
        { provide: PlatformService, useValue: { communityOff: signal(false) } },
        { provide: ClientGate, useValue: { allow, signedInOtherRole: () => false } },
        { provide: CommunityService, useValue: community },
      ],
    });
  });

  it('lists them with their address, in the language of the page', async () => {
    await open(GroupsPage);
    const links = [...page().querySelectorAll('li a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/community/groups/hiking', '/community/groups/food']);
    expect(links[0].textContent).toContain('hiking en');
  });

  it('joins one, and shows the count of the answer', async () => {
    community.setMembership.mockReturnValue(of(group('hiking', { joined: true, memberCount: 3 })));
    await open(GroupsPage);
    join().click();
    await settle();
    expect(community.setMembership).toHaveBeenCalledWith('id-hiking', true);
    expect(join().textContent).toContain('COMMUNITY.LEAVE');
  });

  it('asks a visitor to sign in before they join', async () => {
    allow.mockReturnValue(false);
    await open(GroupsPage);
    join().click();
    expect(community.setMembership).not.toHaveBeenCalled();
  });

  it('takes away a group that no longer exists', async () => {
    community.setMembership.mockReturnValue(throwError(() => new ApiError('NOT_FOUND', '', 404)));
    await open(GroupsPage);
    join().click();
    await settle();
    expect(page().querySelectorAll('li a')).toHaveLength(1);
  });

  it('shows a group with its posts; "post here" once it is joined', async () => {
    community.setMembership.mockReturnValue(of(group('hiking', { joined: true })));
    await open(GroupPage, 'hiking');
    expect(community.posts).toHaveBeenCalledWith({ groupId: 'hiking', page: 1 });
    const post = () => page().querySelector('a[href="/account/posts/new?group=hiking"]');
    expect(post()).toBeNull();
    join().click();
    await settle();
    expect(post()).not.toBeNull();
    expect(document.title).toBe('hiking en | MarocSphere');
  });

  it('says that a group does not exist', async () => {
    community.group.mockReturnValue(throwError(() => new ApiError('NOT_FOUND', '', 404)));
    await open(GroupPage, 'unknown');
    expect(page().textContent).toContain('COMMUNITY.GROUP_GONE');
    expect(document.head.querySelector('meta[name=robots]')?.getAttribute('content')).toContain('noindex');
  });
});
