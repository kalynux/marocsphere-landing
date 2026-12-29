import { of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { OwnPost } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { MAX_TAGS, PostDraft, fileProblem } from './post-draft';

const file = (name: string, type = 'image/jpeg') => new File(['x'], name, { type });
const image = (id: string) => ({ id, url: `https://images.example/${id}`, cover: false, sizes: null });
const own = (over: Partial<OwnPost> = {}): OwnPost => ({
  id: 'd1', status: 'DRAFT', text: null, images: [], group: null, tags: [], likeCount: 0, hidden: null, createdAt: '', publishedAt: null, ...over,
});
const refuse = (code: string, status = 400) => throwError(() => new ApiError(code, '', status));

describe('PostDraft', () => {
  let calls: string[];
  let draft: PostDraft;
  const api = {
    createDraft: vi.fn(), changeDraft: vi.fn(), addPhoto: vi.fn(), orderPhotos: vi.fn(), removePhoto: vi.fn(), publish: vi.fn(),
  };

  beforeEach(() => {
    calls = [];
    const says = <T>(name: string, answer: (...args: never[]) => T) => (...args: unknown[]) => {
      calls.push([name, ...args.map((a) => (a instanceof File ? a.name : typeof a === 'string' ? a : JSON.stringify(a)))].join(' '));
      return answer(...(args as never[]));
    };
    api.createDraft.mockImplementation(says('create', () => of(own())));
    api.changeDraft.mockImplementation(says('change', () => of(own())));
    api.addPhoto.mockImplementation(says('photo', (_id: string, f: File) => of(image(f.name))));
    api.orderPhotos.mockImplementation(says('order', () => of([])));
    api.removePhoto.mockImplementation(says('remove', () => of(null)));
    api.publish.mockImplementation(says('publish', () => of(own({ status: 'PUBLISHED' }))));
    draft = new PostDraft(api as unknown as CommunityService);
  });

  it('makes the draft, sends the photos one after the other, then publishes', async () => {
    draft.text.set('  Fès le matin ');
    draft.addPhoto(file('a'));
    draft.addPhoto(file('b'));
    expect(await draft.publish()).toMatchObject({ status: 'PUBLISHED' });
    expect(calls).toEqual(['create {"text":"Fès le matin","groupId":null,"tags":[]}', 'photo d1 a', 'photo d1 b', 'publish d1']);
    expect(draft.changed()).toBe(false);
  });

  it('does not publish without a refused photo being taken out, and sends none twice', async () => {
    api.addPhoto.mockImplementationOnce(() => refuse('UPLOAD_IMAGE_UNREADABLE'));
    const bad = draft.addPhoto(file('bad'));
    draft.addPhoto(file('good'));
    expect(await draft.publish()).toBeNull();
    expect(draft.photos()[0].refused).toBe('UPLOAD_IMAGE_UNREADABLE');
    expect(calls.at(-1)).toBe('photo d1 good');
    draft.removePhoto(bad.key);
    calls = [];
    expect(await draft.publish()).not.toBeNull();
    expect(calls).toEqual(['change d1 {"text":null,"groupId":null,"tags":[]}', 'publish d1']);
  });

  it('keeps everything after a failure, and goes on where it stopped', async () => {
    draft.text.set('Un texte');
    draft.addPhoto(file('a'));
    draft.addPhoto(file('b'));
    api.addPhoto.mockReturnValueOnce(of(image('a'))).mockReturnValueOnce(refuse('UPLOAD_BUSY', 503));
    await expect(draft.publish()).rejects.toMatchObject({ code: 'UPLOAD_BUSY' });
    expect([draft.text(), draft.photos().length, draft.id(), draft.changed()]).toEqual(['Un texte', 2, 'd1', true]);
    calls = [];
    await draft.publish();
    expect(calls.slice(1)).toEqual(['photo d1 b', 'publish d1']);
  });

  it('changes an opened draft: photos taken out, added and moved', async () => {
    draft.open(own({ text: 'Avant', images: [image('x'), image('y')] }));
    expect(draft.changed()).toBe(false);
    draft.removePhoto(draft.photos()[0].key);
    draft.addPhoto(file('z'));
    draft.movePhoto(1, -1);
    await draft.save();
    expect(calls.slice(1)).toEqual(['remove d1 x', 'photo d1 z', 'order d1 ["z","y"]']);
  });

  it('starts again from what is here when the draft is gone', async () => {
    draft.open(own({ text: 'Avant', images: [image('x')] }));
    draft.addPhoto(file('a'));
    draft.forget();
    await draft.save();
    expect(calls).toEqual(['create {"text":"Avant","groupId":null,"tags":[]}', 'photo d1 a']);
  });

  it('takes a tag once, and five at most', () => {
    const tag = (id: string) => ({ type: 'GUIDE' as const, id, title: id, shareToken: null });
    for (const id of ['1', '1', '2', '3', '4', '5', '6']) draft.addTag(tag(id));
    expect(draft.tags().map((t) => t.id)).toEqual(['1', '2', '3', '4', '5']);
    expect(MAX_TAGS).toBe(5);
  });

  it('knows a file that can never be a photo', () => {
    expect(fileProblem(file('a.pdf', 'application/pdf'))).toBe('UPLOAD_NOT_AN_IMAGE');
    const big = file('a.jpg');
    Object.defineProperty(big, 'size', { value: 11 * 1024 * 1024 });
    expect(fileProblem(big)).toBe('UPLOAD_TOO_LARGE');
    expect(fileProblem(file('a.webp', 'image/webp'))).toBe('');
  });
});
