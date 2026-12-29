import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { AddressConfirmation } from '@core/auth/address-confirmation';
import { OwnPost } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { BlockedPeople } from '../profile/blocked-people';
import { PostsPage } from './posts-page';

const post = (id: string, over: Partial<OwnPost> = {}): OwnPost => ({
  id, status: 'PUBLISHED', text: id, images: [], group: null, tags: [], likeCount: 2, hidden: null,
  createdAt: '2026-12-30T04:00:00Z', publishedAt: '2026-12-30T04:00:00Z', ...over,
});

describe('my posts and the people I blocked', () => {
  const api = { myPosts: vi.fn(), removePost: vi.fn(), blocks: vi.fn(), unblock: vi.fn() };
  const showModal = HTMLDialogElement.prototype.showModal;
  let fixture: ComponentFixture<unknown>;
  const page = () => fixture.nativeElement as HTMLElement;
  const links = () => [...page().querySelectorAll('li a')].map((a) => a.getAttribute('href'));

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideTranslateService(),
        { provide: PlatformService, useValue: { communityOff: signal(false) } },
        { provide: AddressConfirmation, useValue: { waiting: signal(false) } },
        { provide: CommunityService, useValue: api },
      ],
    });
  });
  afterEach(() => (HTMLDialogElement.prototype.showModal = showModal));

  const posts = (...items: OwnPost[]) => {
    api.myPosts.mockReturnValue(of({ items, meta: { total: items.length, page: 1, limit: 20, pages: 1 } }));
    fixture = TestBed.createComponent(PostsPage);
    fixture.detectChanges();
  };

  it('opens a draft in the editor and a post on the site, and no hidden post', () => {
    posts(post('a', { status: 'DRAFT', publishedAt: null }), post('b'), post('c', { hidden: { at: '', reason: null, automatic: true } }));
    expect(links()).toEqual(['/account/posts/a', '/community/posts/b']);
  });

  it('says why a post is hidden, or that staff are looking', () => {
    posts(post('a', { hidden: { at: '', reason: 'Le visage d’un enfant', automatic: false } }), post('b', { hidden: { at: '', reason: null, automatic: true } }));
    const items = page().querySelectorAll('li');
    expect(items[0].textContent).toContain('Le visage d’un enfant');
    expect(items[1].textContent).toContain('COMMUNITY.HIDDEN_AUTOMATIC');
  });

  it('deletes after a question, also what was deleted elsewhere', () => {
    posts(post('a'), post('b'));
    api.removePost.mockReturnValue(throwError(() => new ApiError('NOT_FOUND', '', 404)));
    page().querySelector<HTMLButtonElement>('li button')!.click();
    fixture.detectChanges();
    expect(api.removePost).not.toHaveBeenCalled();
    page().querySelector<HTMLButtonElement>('dialog button')!.click();
    fixture.detectChanges();
    expect(api.removePost).toHaveBeenCalledWith('a');
    expect(links()).toEqual(['/community/posts/b']);
  });

  it('asks for the drafts only', () => {
    posts();
    page().querySelectorAll<HTMLButtonElement>('button[aria-pressed]')[1].click();
    fixture.detectChanges();
    expect(api.myPosts).toHaveBeenLastCalledWith({ status: 'DRAFT', page: 1, limit: 20 });
    expect(page().textContent).toContain('COMMUNITY.NO_DRAFT');
  });

  it('unblocks with the id of the block', () => {
    api.blocks.mockReturnValue(of([{ id: 'k1', name: 'Amina B.', createdAt: '2026-12-30T04:00:00Z' }]));
    api.unblock.mockReturnValue(of(null));
    fixture = TestBed.createComponent(BlockedPeople);
    fixture.detectChanges();
    page().querySelector<HTMLButtonElement>('li button')!.click();
    fixture.detectChanges();
    expect(api.unblock).toHaveBeenCalledWith('k1');
    expect(page().textContent).toContain('COMMUNITY.NOBODY_BLOCKED');
  });
});
