import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { AddressConfirmation } from '@core/auth/address-confirmation';
import { ClientGate } from '@core/auth/client-gate';
import { Session } from '@core/auth/session';
import { Group, OwnPost } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { PostEditor } from './post-editor';

const group = (slug: string, joined: boolean): Group => ({
  id: `id-${slug}`, slug, name: { fr: slug, en: slug, ar: slug }, description: { fr: '', en: '', ar: '' }, cover: null, memberCount: 1, postCount: 0, joined,
});
const own = (over: Partial<OwnPost> = {}): OwnPost => ({
  id: 'd1', status: 'DRAFT', text: 'Avant', images: [], group: null, tags: [], likeCount: 0, hidden: null, createdAt: '', publishedAt: null, ...over,
});
const refuse = (code: string, status: number, details: Record<string, unknown> | null = null) => throwError(() => new ApiError(code, '', status, details));

describe('PostEditor', () => {
  const api = { groups: vi.fn(), myPost: vi.fn(), createDraft: vi.fn(), changeDraft: vi.fn(), publish: vi.fn(), setMembership: vi.fn() };
  const waiting = signal(false);
  let fixture: ComponentFixture<PostEditor>;
  let navigate: ReturnType<typeof vi.spyOn>;
  const showModal = HTMLDialogElement.prototype.showModal;
  const page = () => fixture.nativeElement as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    // After every promise of the draft.
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  };
  const open = async (inputs: { id?: string; group?: string } = {}) => {
    fixture = TestBed.createComponent(PostEditor);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await settle();
  };
  const area = () => page().querySelector('textarea')!;
  const type = (text: string) => {
    area().value = text;
    area().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const publish = async () => {
    page().querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    await settle();
  };
  const alert = () => page().querySelector('[role=alert]')?.textContent;

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    vi.resetAllMocks();
    waiting.set(false);
    api.groups.mockReturnValue(of([group('hiking', true), group('food', false)]));
    api.createDraft.mockReturnValue(of(own()));
    api.changeDraft.mockReturnValue(of(own()));
    api.publish.mockReturnValue(of(own({ status: 'PUBLISHED' })));
    TestBed.configureTestingModule({
      imports: [PostEditor],
      providers: [
        provideRouter([]), provideTranslateService(),
        { provide: Session, useValue: { isClient: signal(true), status: signal('signed-in'), user: signal(null) } },
        { provide: AddressConfirmation, useValue: { waiting, state: signal('idle'), error: signal('') } },
        { provide: PlatformService, useValue: { communityOff: signal(false) } },
        { provide: ClientGate, useValue: { allow: () => true, signedInOtherRole: () => false } },
        { provide: CommunityService, useValue: api },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });
  afterEach(() => (HTMLDialogElement.prototype.showModal = showModal));

  it('publishes in the group of the address, then opens the post', async () => {
    await open({ group: 'hiking' });
    type('Un matin au Toubkal');
    expect(page().querySelector('#post-count')?.textContent).toContain('19 / 2000');
    await publish();
    expect(api.createDraft).toHaveBeenCalledWith({ text: 'Un matin au Toubkal', groupId: 'id-hiking', tags: [] });
    expect(navigate).toHaveBeenCalledWith(['/community/posts', 'd1'], { replaceUrl: true });
    expect(fixture.componentInstance.mayLeave()).toBe(true);
  });

  it('says that the post is public before it is published', async () => {
    await open();
    expect(page().textContent).toContain('COMMUNITY.PUBLIC_NOTICE');
  });

  it('asks for a text or a photo, without a call', async () => {
    await open();
    await publish();
    expect(alert()).toContain('COMMUNITY.EMPTY_POST');
    expect(api.createDraft).not.toHaveBeenCalled();
  });

  it('keeps what was typed when it is refused', async () => {
    api.createDraft.mockReturnValue(refuse('RATE_LIMITED', 429, { retryAfterSeconds: 600 }));
    await open();
    type('Longtemps écrit');
    await publish();
    expect(alert()).toContain('COMMON.ERROR_RATE_LIMITED');
    expect(area().value).toBe('Longtemps écrit');
  });

  it('offers the link again while the address is not confirmed', async () => {
    waiting.set(true);
    await open();
    expect(page().textContent).toContain('COMMUNITY.CONFIRM_FIRST');
    expect(page().querySelector('app-resend-confirmation')).not.toBeNull();
  });

  it('offers to join the group they are not in', async () => {
    api.setMembership.mockReturnValue(of(group('food', true)));
    await open({ group: 'food' });
    expect(page().textContent).toContain('COMMUNITY.NOT_JOINED');
    page().querySelector<HTMLButtonElement>('app-join-button button')!.click();
    await settle();
    expect(page().querySelector('app-join-button')).toBeNull();
  });

  it('shows which item is no longer on the site', async () => {
    api.myPost.mockReturnValue(of(own({ tags: [{ type: 'GUIDE', id: 'g1', title: 'Hassan', shareToken: null }, { type: 'LANDMARK', id: 'l1', title: 'Koutoubia', shareToken: null }] })));
    api.changeDraft.mockReturnValue(refuse('VALIDATION_ERROR', 400, { fields: { 'tags[1].id': 'not on the site' } }));
    await open({ id: 'd1' });
    await publish();
    expect(alert()).toContain('COMMUNITY.TAG_REFUSED');
    expect(page().querySelector('li.border-red-400')?.textContent).toContain('Koutoubia');
  });

  it('makes a new draft of the text when the old one was deleted meanwhile', async () => {
    api.myPost.mockReturnValueOnce(of(own())).mockReturnValueOnce(refuse('NOT_FOUND', 404));
    api.changeDraft.mockReturnValue(refuse('NOT_FOUND', 404));
    await open({ id: 'd1' });
    await publish();
    expect(alert()).toContain('COMMUNITY.DRAFT_GONE');
    await publish();
    expect(api.createDraft).toHaveBeenCalledWith({ text: 'Avant', groupId: null, tags: [] });
  });

  it('lets them choose another group when it was archived', async () => {
    api.myPost.mockReturnValue(of(own({ group: { id: 'id-hiking', slug: 'hiking', name: { fr: '', en: '', ar: '' } } })));
    api.publish.mockReturnValue(refuse('NOT_FOUND', 404));
    await open({ id: 'd1' });
    await publish();
    expect(alert()).toContain('COMMUNITY.GROUP_ARCHIVED');
    expect(page().querySelector('select')?.value).toBe('');
  });

  it('opens the post instead when it is published already', async () => {
    api.myPost.mockReturnValue(of(own({ status: 'PUBLISHED' })));
    await open({ id: 'd1' });
    expect(navigate).toHaveBeenCalledWith(['/community/posts', 'd1'], { replaceUrl: true });
  });

  it('refuses a file that is not a photo, and says which', async () => {
    await open();
    const input = page().querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'plan.pdf', { type: 'application/pdf' })] });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(alert()).toContain('plan.pdf : COMMUNITY.PHOTO_NOT_AN_IMAGE');
    expect(page().querySelectorAll('ol li')).toHaveLength(0);
  });

  it('asks before it loses what was typed', async () => {
    await open();
    expect(fixture.componentInstance.mayLeave()).toBe(true);
    type('Pas enregistré');
    const answer = fixture.componentInstance.mayLeave();
    fixture.detectChanges();
    page().querySelectorAll<HTMLButtonElement>('app-confirm-dialog button')[1].click();
    expect(await answer).toBe(false);
  });
});
