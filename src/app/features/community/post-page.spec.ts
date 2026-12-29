import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { Observable, of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ClientGate } from '@core/auth/client-gate';
import { Session } from '@core/auth/session';
import { Post } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { PostPage, startOf } from './post-page';

const size = (width: number) => ({ url: `https://images.example/${width}.webp`, width, height: width / 2 });
const POST: Post = {
  id: 'p1', text: 'Une matinée\nau tour de potier.', author: { name: 'Sophie M.' }, group: null, tags: [],
  images: [{ id: 'i1', url: 'https://images.example/1600.webp', cover: true, sizes: { card: size(480), page: size(960), full: size(1600) } }],
  likeCount: 1, liked: false, mine: false, publishedAt: '2026-12-30T04:00:00Z',
};

describe('PostPage', () => {
  const isClient = signal(false);
  const answer = vi.fn<() => Observable<Post>>();
  let fixture: ComponentFixture<PostPage>;
  const page = () => fixture.nativeElement as HTMLElement;
  const meta = (name: string) => document.head.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.getAttribute('content');
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    isClient.set(false);
    answer.mockReset().mockReturnValue(of(POST));
    TestBed.configureTestingModule({
      imports: [PostPage],
      providers: [
        provideRouter([]), provideTranslateService(),
        { provide: Session, useValue: { isClient, status: signal('signed-out'), user: signal(null) } },
        { provide: PlatformService, useValue: { communityOff: signal(false) } },
        { provide: ClientGate, useValue: {} },
        { provide: CommunityService, useValue: { post: answer } },
      ],
    });
    fixture = TestBed.createComponent(PostPage);
    fixture.componentRef.setInput('id', 'p1');
  });

  it('describes the post for the previews, and asks not to be indexed', async () => {
    await settle();
    expect(meta('og:title')).toBe('Sophie M. | MarocSphere');
    expect(meta('og:description')).toBe('Une matinée au tour de potier.');
    expect(meta('og:image')).toBe('https://images.example/1600.webp');
    expect([meta('og:image:width'), meta('og:image:height')]).toEqual(['1600', '800']);
    expect(meta('og:url')).toContain('/community/posts/p1');
    expect(document.head.querySelector('link[rel=canonical]')?.getAttribute('href')).toContain('/community/posts/p1');
    expect(meta('robots')).toContain('noindex');
  });

  it('has the site’s own picture, without a size, for a post without a photo', async () => {
    answer.mockReturnValue(of({ ...POST, images: [] }));
    await settle();
    expect(meta('og:image')).toContain('LOGOPRINCIPALE');
    expect(meta('og:image:width')).toBeUndefined();
  });

  it('reads it again for the client, who sees what is theirs', async () => {
    await settle();
    answer.mockReturnValue(of({ ...POST, mine: true, liked: true }));
    isClient.set(true);
    await settle();
    expect(page().querySelector('button[title="COMMUNITY.DELETE"]')).not.toBeNull();
    expect(page().querySelector('button[aria-pressed=true]')).not.toBeNull();
  });

  it('says that a post is gone', async () => {
    answer.mockReturnValue(throwError(() => new ApiError('NOT_FOUND', '', 404)));
    await settle();
    expect(page().textContent).toContain('COMMUNITY.POST_GONE');
    expect(page().querySelector('app-post-card')).toBeNull();
  });

  it('takes away a post whose author the client blocked', async () => {
    await settle();
    answer.mockReturnValue(throwError(() => new ApiError('NOT_FOUND', '', 404)));
    isClient.set(true);
    await settle();
    expect(page().querySelector('app-post-card')).toBeNull();
  });
});

describe('startOf', () => {
  it('keeps a short text, and cuts a long one between two words', () => {
    expect(startOf('Fès\n\n le matin ')).toBe('Fès le matin');
    expect(startOf('un deux trois', 9)).toBe('un deux…');
    expect(startOf('a🌍', 2)).toBe('a…');
  });
});
