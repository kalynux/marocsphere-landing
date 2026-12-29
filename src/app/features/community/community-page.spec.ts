import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ClientGate } from '@core/auth/client-gate';
import { Session } from '@core/auth/session';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { CommunityPage } from './community-page';

const post = (id: string) => ({ id, text: id, images: [], author: { name: null }, group: null, tags: [], likeCount: 0, liked: false, mine: false, publishedAt: '2026-12-30T04:00:00Z' });

describe('CommunityPage', () => {
  const isClient = signal(false);
  const communityOff = signal(false);
  const posts = vi.fn();
  let fixture: ComponentFixture<CommunityPage>;
  const page = () => fixture.nativeElement as HTMLElement;
  const start = (scope?: string) => {
    fixture = TestBed.createComponent(CommunityPage);
    fixture.componentRef.setInput('scope', scope);
    fixture.detectChanges();
  };

  beforeEach(() => {
    isClient.set(false);
    communityOff.set(false);
    posts.mockReset().mockReturnValue(of({ items: [post('a'), post('b')], meta: { total: 2, page: 1, limit: 20, pages: 1 } }));
    TestBed.configureTestingModule({
      imports: [CommunityPage],
      providers: [
        provideRouter([]), provideTranslateService(),
        { provide: Session, useValue: { isClient, status: signal('signed-out'), user: signal(null) } },
        { provide: PlatformService, useValue: { communityOff } },
        { provide: ClientGate, useValue: {} },
        { provide: CommunityService, useValue: { posts } },
      ],
    });
  });

  it('shows everybody the posts, and no choice of groups to a visitor', () => {
    start('MY_GROUPS');
    expect(page().querySelectorAll('app-post-card')).toHaveLength(2);
    expect(page().textContent).toContain('COMMUNITY.A_TRAVELLER');
    expect(page().querySelector('nav')).toBeNull();
    expect(posts).toHaveBeenCalledWith({ scope: undefined, page: 1 });
  });

  it('asks again once the client is known, for their groups when they chose them', () => {
    start('MY_GROUPS');
    isClient.set(true);
    fixture.detectChanges();
    expect(posts).toHaveBeenLastCalledWith({ scope: 'MY_GROUPS', page: 1 });
    expect(page().querySelector('nav [aria-current=page]')?.textContent).toContain('COMMUNITY.MY_GROUPS');
  });

  it('says that there is nothing yet', () => {
    posts.mockReturnValue(of({ items: [], meta: { total: 0, page: 1, limit: 20, pages: 0 } }));
    start();
    expect(page().textContent).toContain('COMMUNITY.NONE');
  });

  it('says why it failed, with a way to try again', () => {
    posts.mockReturnValue(throwError(() => new ApiError('NETWORK_ERROR', '', 0)));
    start();
    expect(page().querySelector('[role=alert]')?.textContent).toContain('COMMON.ERROR_NETWORK');
    expect(page().textContent).toContain('COMMON.RETRY');
  });

  it('is a page that does not exist while the community is off', () => {
    posts.mockReturnValue(throwError(() => new ApiError('COMMUNITY_DISABLED', '', 503)));
    start();
    fixture.detectChanges();
    expect(page().querySelector('app-not-found')).not.toBeNull();
    expect(page().querySelector('app-post-feed')).toBeNull();
  });
});
