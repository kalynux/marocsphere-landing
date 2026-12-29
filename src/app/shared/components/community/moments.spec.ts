import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { Session } from '@core/auth/session';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { Moments } from './moments';

describe('Moments', () => {
  const posts = vi.fn();
  const status = signal('unknown');
  const communityOff = signal(false);
  let fixture: ComponentFixture<Moments>;
  const page = () => fixture.nativeElement as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(() => {
    posts.mockReset();
    status.set('signed-out');
    communityOff.set(false);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideTranslateService(),
        { provide: Session, useValue: { status } },
        { provide: PlatformService, useValue: { known: signal(true), communityOff } },
        { provide: CommunityService, useValue: { posts } },
      ],
    });
    fixture = TestBed.createComponent(Moments);
    fixture.componentRef.setInput('of', 'LANDMARK');
    fixture.componentRef.setInput('id', 'l1');
  });

  it('shows the posts that point at the item, once it is known who reads', async () => {
    posts.mockReturnValue(of({ items: [{ id: 'p1', text: 'Au coucher du soleil', images: [], author: { name: 'Amina B.' }, publishedAt: '2026-12-30T04:00:00Z' }], meta: null }));
    status.set('unknown');
    await settle();
    expect(posts).not.toHaveBeenCalled();
    status.set('signed-out');
    await settle();
    expect(posts).toHaveBeenCalledWith({ tagType: 'LANDMARK', tagId: 'l1', limit: 3 });
    expect(page().querySelector('a')?.getAttribute('href')).toBe('/community/posts/p1');
  });

  it('is absent when there is none, and when they cannot be read', async () => {
    posts.mockReturnValue(of({ items: [], meta: null }));
    await settle();
    expect(page().children).toHaveLength(0);
    posts.mockReturnValue(throwError(() => new ApiError('INTERNAL_ERROR', '', 500)));
    fixture.componentRef.setInput('id', 'l2');
    await settle();
    expect(posts).toHaveBeenCalledTimes(2);
    expect(page().children).toHaveLength(0);
  });

  it('asks nothing while the community is off', async () => {
    communityOff.set(true);
    await settle();
    expect(posts).not.toHaveBeenCalled();
  });
});
