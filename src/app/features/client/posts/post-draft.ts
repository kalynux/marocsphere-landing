import { computed, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ImageView } from '@core/models/catalog';
import { OwnPost, PostBody, PostTag } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';

/** The API's limits. */
export const MAX_TEXT = 2000;
export const MAX_TAGS = 5;
export const MAX_PHOTOS = 10;
const MAX_BYTES = 10 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** The photo itself is the trouble: sending it again would be refused again. */
const USELESS = ['UPLOAD_NOT_AN_IMAGE', 'UPLOAD_IMAGE_UNREADABLE', 'UPLOAD_IMAGE_TOO_MANY_PIXELS', 'UPLOAD_TOO_LARGE', 'HTTP_413'];

export interface DraftPhoto {
  key: number;
  /** Of a photo chosen here. */
  file: File | null;
  /** Once the API has it. */
  image: ImageView | null;
  /** A small picture of `file`. */
  preview: string | null;
  /** The code the API refused it with. */
  refused: string;
}

/** Why a chosen file cannot be a photo of the post, before it is sent; `''` when it can. */
export function fileProblem(file: File): string {
  if (!PHOTO_TYPES.includes(file.type)) return 'UPLOAD_NOT_AN_IMAGE';
  return file.size > MAX_BYTES ? 'UPLOAD_TOO_LARGE' : '';
}

/**
 * The post in the editor, and what the API has of it. `save` brings the API to what is shown, one call after the
 * other, and each step that succeeded is kept: after a failure nothing is typed or sent twice.
 */
export class PostDraft {
  readonly id = signal<string | null>(null);
  readonly text = signal('');
  readonly groupId = signal<string | null>(null);
  readonly tags = signal<PostTag[]>([]);
  readonly photos = signal<DraftPhoto[]>([]);
  /** The photo on its way, among those to send. */
  readonly sending = signal<{ key: number; n: number; count: number } | null>(null);
  readonly empty = computed(() => !this.text().trim() && this.photos().length === 0);
  readonly changed = computed(() => this.fingerprint() !== this.saved());

  /** The images the API has, in its order; and among them those taken out here. */
  private stored: string[] = [];
  private readonly fingerprint = computed(() =>
    JSON.stringify([this.text().trim(), this.groupId(), this.tags().map((t) => t.type + t.id), this.photos().map((p) => p.key)]),
  );
  private readonly saved = signal(this.fingerprint());
  private nextKey = 1;

  constructor(private readonly community: CommunityService) {}

  open(post: OwnPost): void {
    this.id.set(post.id);
    this.text.set(post.text ?? '');
    this.groupId.set(post.group?.id ?? null);
    this.tags.set(post.tags);
    this.stored = post.images.map((i) => i.id);
    this.photos.set(post.images.map((image) => ({ key: this.nextKey++, file: null, image, preview: null, refused: '' })));
    this.keep();
  }

  addPhoto(file: File): DraftPhoto {
    const photo: DraftPhoto = { key: this.nextKey++, file, image: null, preview: null, refused: '' };
    this.photos.update((all) => [...all, photo]);
    return photo;
  }

  changePhoto(key: number, change: Partial<DraftPhoto>): void {
    this.photos.update((all) => all.map((p) => (p.key === key ? { ...p, ...change } : p)));
  }

  removePhoto(key: number): void {
    this.photos.update((all) => all.filter((p) => p.key !== key));
  }

  movePhoto(index: number, by: 1 | -1): void {
    this.photos.update((all) => {
      const next = [...all];
      const other = index + by;
      if (next[other]) [next[index], next[other]] = [next[other], next[index]];
      return next;
    });
  }

  addTag(tag: PostTag): void {
    if (this.tags().length >= MAX_TAGS || this.tags().some((t) => t.type === tag.type && t.id === tag.id)) return;
    this.tags.update((all) => [...all, tag]);
  }

  removeTag(tag: PostTag): void {
    this.tags.update((all) => all.filter((t) => t !== tag));
  }

  /** `false` when the API refused a photo (each says why); any other refusal is thrown. */
  async save(): Promise<boolean> {
    const body: PostBody = {
      text: this.text().trim() || null,
      groupId: this.groupId(),
      tags: this.tags().map(({ type, id }) => ({ type, id })),
    };
    const known = this.id();
    const post = await ask(known ? this.community.changeDraft(known, body) : this.community.createDraft(body));
    this.id.set(post.id);
    await this.removeOld(post.id);
    await this.sendNew(post.id);
    await this.putInOrder(post.id);
    if (this.photos().some((p) => !p.image)) return false;
    this.keep();
    return true;
  }

  /** `null` when a photo was refused: the draft is kept, nothing is published. */
  async publish(): Promise<OwnPost | null> {
    if (!(await this.save())) return null;
    return ask(this.community.publish(this.id()!));
  }

  /** The API no longer has the draft: what is here can make a new one, but for the photos sent from elsewhere. */
  forget(): void {
    this.id.set(null);
    this.stored = [];
    this.photos.update((all) => all.filter((p) => p.file).map((p) => ({ ...p, image: null })));
    this.saved.set('');
  }

  private keep(): void {
    this.saved.set(this.fingerprint());
  }

  private async removeOld(id: string): Promise<void> {
    const kept = new Set(this.photos().map((p) => p.image?.id));
    for (const image of this.stored.filter((i) => !kept.has(i))) {
      try {
        await ask(this.community.removePhoto(id, image));
      } catch (err) {
        if (ApiError.from(err).code !== 'NOT_FOUND') throw err;
      }
      this.stored = this.stored.filter((i) => i !== image);
    }
  }

  private async sendNew(id: string): Promise<void> {
    const waiting = this.photos().filter((p) => p.file && !p.image && !USELESS.includes(p.refused));
    try {
      for (const [i, photo] of waiting.entries()) {
        this.sending.set({ key: photo.key, n: i + 1, count: waiting.length });
        this.changePhoto(photo.key, { refused: '' });
        try {
          const image = await ask(this.community.addPhoto(id, photo.file!));
          this.stored.push(image.id);
          this.changePhoto(photo.key, { image });
        } catch (err) {
          const code = ApiError.from(err).code;
          // The others may still go.
          if (!USELESS.includes(code)) throw err;
          this.changePhoto(photo.key, { refused: code });
        }
      }
    } finally {
      this.sending.set(null);
    }
  }

  private async putInOrder(id: string): Promise<void> {
    const order = this.photos().flatMap((p) => (p.image ? [p.image.id] : []));
    if (order.join() === this.stored.join()) return;
    await ask(this.community.orderPhotos(id, order));
    this.stored = order;
  }
}

const ask = <T>(call: Observable<T>): Promise<T> => firstValueFrom(call);
