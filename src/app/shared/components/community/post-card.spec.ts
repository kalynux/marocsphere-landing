import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { Subject, of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ClientGate } from '@core/auth/client-gate';
import { Session } from '@core/auth/session';
import { Post } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { PostCard, PostEnd } from './post-card';

const POST: Post = {
  id: 'p1', text: 'Fès\n<b>le matin</b>', images: [], author: { name: 'Sophie M.' }, group: null, tags: [],
  likeCount: 3, liked: false, mine: false, publishedAt: '2026-12-30T04:00:00Z',
};

describe('PostCard', () => {
  const isClient = signal(true);
  const allow = vi.fn();
  const community = { setLike: vi.fn(), blockAuthor: vi.fn(), removePost: vi.fn() };
  let fixture: ComponentFixture<PostCard>;
  let ends: PostEnd[];
  const page = () => fixture.nativeElement as HTMLElement;
  const heart = () => page().querySelector<HTMLButtonElement>('button[aria-pressed]')!;
  const press = (button: HTMLElement) => {
    button.click();
    fixture.detectChanges();
  };
  const showModal = HTMLDialogElement.prototype.showModal;

  const show = (post: Post) => {
    fixture = TestBed.createComponent(PostCard);
    fixture.componentRef.setInput('post', post);
    ends = [];
    fixture.componentInstance.ended.subscribe((end) => ends.push(end));
    fixture.detectChanges();
  };

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    vi.clearAllMocks();
    allow.mockReturnValue(true);
    isClient.set(true);
    TestBed.configureTestingModule({
      imports: [PostCard],
      providers: [
        provideRouter([]), provideTranslateService(),
        { provide: Session, useValue: { isClient, status: signal('signed-in'), user: signal(null) } },
        { provide: ClientGate, useValue: { allow, signedInOtherRole: () => false } },
        { provide: CommunityService, useValue: community },
      ],
    });
    show(POST);
  });
  afterEach(() => (HTMLDialogElement.prototype.showModal = showModal));

  it('shows the text as text, with its line breaks', () => {
    const text = page().querySelector('p[dir=auto]')!;
    expect(text.textContent).toBe(POST.text);
    expect(text.children).toHaveLength(0);
  });

  it('likes at once, then shows what the API counts', () => {
    const answer = new Subject<{ liked: boolean; likeCount: number }>();
    community.setLike.mockReturnValue(answer);
    press(heart());
    expect(heart().getAttribute('aria-pressed')).toBe('true');
    expect(heart().textContent).toContain('4');
    answer.next({ liked: true, likeCount: 9 });
    fixture.detectChanges();
    expect(heart().textContent).toContain('9');
  });

  it('puts the heart back when the like is refused', () => {
    community.setLike.mockReturnValue(throwError(() => new ApiError('RATE_LIMITED', '', 429, { retryAfterSeconds: 20 })));
    press(heart());
    expect(heart().getAttribute('aria-pressed')).toBe('false');
    expect(heart().textContent).toContain('3');
    expect(page().querySelector('[role=alert]')?.textContent).toContain('COMMON.ERROR_RATE_LIMITED');
  });

  it('ends on what was pressed last while an answer was on its way', () => {
    const first = new Subject<{ liked: boolean; likeCount: number }>();
    community.setLike.mockReturnValueOnce(first).mockReturnValueOnce(of({ liked: false, likeCount: 3 }));
    press(heart());
    press(heart());
    expect(community.setLike).toHaveBeenCalledTimes(1);
    first.next({ liked: true, likeCount: 4 });
    fixture.detectChanges();
    expect(community.setLike.mock.calls).toEqual([['p1', true], ['p1', false]]);
    expect(heart().getAttribute('aria-pressed')).toBe('false');
  });

  it('asks a visitor to sign in, and changes nothing', () => {
    allow.mockReturnValue(false);
    press(heart());
    expect(community.setLike).not.toHaveBeenCalled();
    expect(heart().getAttribute('aria-pressed')).toBe('false');
  });

  it('leaves the page when the post is gone', () => {
    community.setLike.mockReturnValue(throwError(() => new ApiError('NOT_FOUND', '', 404)));
    press(heart());
    expect(ends).toEqual(['missing']);
  });

  it('blocks its author after a question', () => {
    community.blockAuthor.mockReturnValue(of({}));
    press(page().querySelector<HTMLButtonElement>('button[title="COMMUNITY.BLOCK"]')!);
    expect(community.blockAuthor).not.toHaveBeenCalled();
    press(page().querySelector<HTMLButtonElement>('dialog button')!);
    expect(community.blockAuthor).toHaveBeenCalledWith('p1');
    expect(ends).toEqual(['blocked']);
  });

  it('offers to delete my own post, not to report it or block me', () => {
    show({ ...POST, mine: true });
    expect(page().querySelector('app-report-button')).toBeNull();
    expect(page().querySelector('button[title="COMMUNITY.BLOCK"]')).toBeNull();
    community.removePost.mockReturnValue(of(null));
    press(page().querySelector<HTMLButtonElement>('button[title="COMMUNITY.DELETE"]')!);
    press(page().querySelector<HTMLButtonElement>('dialog button')!);
    expect(ends).toEqual(['deleted']);
  });

  it('opens a shared trip with its link, and anything else with its id', () => {
    show({
      ...POST,
      tags: [
        { type: 'ITINERARY', id: 'i1', title: 'Trois jours', shareToken: 'secret' },
        { type: 'GUIDE', id: 'g1', title: 'Youssef', shareToken: null },
      ],
    });
    expect([...page().querySelectorAll('app-post-tags a')].map((a) => a.getAttribute('href'))).toEqual(['/trips/secret', '/guides/g1']);
  });
});
