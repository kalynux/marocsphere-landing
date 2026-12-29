import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { AddressConfirmation } from '@core/auth/address-confirmation';
import { Group, OwnPost, PostTag, PostTagType } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { JoinButton } from '@shared/components/community/join-button';
import { TAG_ICONS } from '@shared/components/community/post-tags';
import { ResendConfirmation } from '@shared/components/confirm-address/resend-confirmation';
import { ConfirmDialog } from '@shared/components/confirm-dialog';
import { FormError } from '@shared/components/form-error/form-error';
import { Choice, ItemPicker, PickerKind } from '@shared/components/item-picker';
import { Photo } from '@shared/components/photo';
import { LocalTextPipe } from '@shared/pipes/local-text.pipe';
import { smallPicture } from '@shared/utils/small-picture';
import { NotFound } from '../../not-found/not-found';
import { DraftPhoto, MAX_PHOTOS, MAX_TAGS, MAX_TEXT, PHOTO_TYPES, PostDraft, fileProblem } from './post-draft';

/** One text per reason a photo cannot be used, or not now. */
const PHOTO_ERRORS: Record<string, string> = {
  UPLOAD_NOT_AN_IMAGE: 'COMMUNITY.PHOTO_NOT_AN_IMAGE',
  UPLOAD_IMAGE_UNREADABLE: 'COMMUNITY.PHOTO_UNREADABLE',
  UPLOAD_IMAGE_TOO_MANY_PIXELS: 'COMMUNITY.PHOTO_TOO_MANY_PIXELS',
  UPLOAD_TOO_LARGE: 'COMMUNITY.PHOTO_TOO_LARGE',
  HTTP_413: 'COMMUNITY.PHOTO_TOO_LARGE',
};
const TEXTS: Record<string, string> = {
  ...PHOTO_ERRORS,
  UPLOAD_BUSY: 'COMMUNITY.PHOTO_BUSY',
  STORAGE_UNAVAILABLE: 'COMMUNITY.PHOTO_BUSY',
  POST_IMAGE_LIMIT_REACHED: 'COMMUNITY.PHOTO_LIMIT',
  POST_EMPTY: 'COMMUNITY.EMPTY_POST',
  POST_ALREADY_PUBLISHED: 'COMMUNITY.ALREADY_PUBLISHED',
  GROUP_NOT_JOINED: 'COMMUNITY.NOT_JOINED',
  CONFLICT: 'COMMUNITY.DRAFT_CONFLICT',
  COMMUNITY_DISABLED: 'COMMUNITY.OFF',
};

/** A new post, or a draft to finish. `?group=<slug>`: the group it is for. */
@Component({
  selector: 'app-post-editor',
  imports: [RouterLink, TranslatePipe, ConfirmDialog, FormError, ItemPicker, JoinButton, LocalTextPipe, NotFound, Photo, ResendConfirmation],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './post-editor.html',
  host: { '(window:beforeunload)': 'beforeUnload($event)' },
})
export class PostEditor implements OnInit {
  readonly id = input<string>();
  readonly group = input<string>();

  private readonly community = inject(CommunityService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly texts = inject(ErrorTexts);
  private readonly translate = inject(TranslateService);
  protected readonly waitsForAddress = inject(AddressConfirmation).waiting;
  protected readonly off = inject(PlatformService).communityOff;

  protected readonly draft = new PostDraft(this.community);
  protected readonly maxText = MAX_TEXT;
  protected readonly maxTags = MAX_TAGS;
  protected readonly maxPhotos = MAX_PHOTOS;
  protected readonly photoTypes = PHOTO_TYPES.join(',');
  protected readonly tagKinds: PickerKind[] = ['LANDMARK', 'EXPERIENCE', 'GUIDE', 'ARTISAN', 'ITINERARY'];
  protected readonly icons = TAG_ICONS;

  protected readonly state = signal<'loading' | 'ready' | 'gone' | 'failed'>('ready');
  protected readonly loadError = signal('');
  protected readonly groups = signal<Group[]>([]);
  protected readonly groupsError = signal('');
  /** Those they are in, and the one chosen. */
  protected readonly choices = computed(() => this.groups().filter((g) => g.joined || g.id === this.draft.groupId()));
  protected readonly chosen = computed(() => this.groups().find((g) => g.id === this.draft.groupId()) ?? null);
  protected readonly working = signal<'save' | 'publish' | null>(null);
  protected readonly error = signal('');
  protected readonly status = signal('');
  /** Files that were not taken, each with its reason. */
  protected readonly notTaken = signal<string[]>([]);
  protected readonly refusedTags = signal<PostTag[]>([]);
  protected readonly picking = signal(false);
  protected readonly leaving = signal(false);
  private leave: ((yes: boolean) => void) | null = null;

  ngOnInit(): void {
    this.load();
    this.loadGroups(this.group());
  }

  protected load(): void {
    const id = this.id();
    if (!id) return;
    this.state.set('loading');
    this.community.myPost(id).subscribe({
      next: (post) => {
        if (post.status === 'PUBLISHED') return this.published(post);
        this.draft.open(post);
        this.state.set('ready');
        this.dropArchivedGroup();
      },
      error: (err: unknown) => {
        this.loadError.set(this.texts.of(err, TEXTS));
        this.state.set(ApiError.from(err).status === 404 ? 'gone' : 'failed');
      },
    });
  }

  protected loadGroups(asked?: string): void {
    this.groupsError.set('');
    this.community.groups().subscribe({
      next: (groups) => {
        this.groups.set(groups);
        const group = groups.find((g) => g.slug === asked);
        if (group) this.draft.groupId.set(group.id);
        else this.dropArchivedGroup();
      },
      error: (err: unknown) => this.groupsError.set(this.texts.of(err, TEXTS)),
    });
  }

  /** Staff archived it since: the post would be refused. */
  private dropArchivedGroup(): void {
    if (this.state() === 'ready' && this.groups().length && this.draft.groupId() && !this.chosen()) this.draft.groupId.set(null);
  }

  protected joined(group: Group | null): void {
    if (group) this.groups.update((all) => all.map((g) => (g.id === group.id ? group : g)));
    else this.loadGroups();
    this.error.set('');
  }

  protected addPhotos(input: HTMLInputElement): void {
    const files = [...(input.files ?? [])];
    // The same file can be chosen again after it was taken out.
    input.value = '';
    this.notTaken.set([]);
    for (const file of files) {
      const problem = this.draft.photos().length >= MAX_PHOTOS ? 'COMMUNITY.PHOTO_LIMIT' : PHOTO_ERRORS[fileProblem(file)];
      if (problem) {
        this.notTaken.update((all) => [...all, `${file.name} : ${this.translate.instant(problem) as string}`]);
        continue;
      }
      const { key } = this.draft.addPhoto(file);
      void smallPicture(file).then((preview) => this.draft.changePhoto(key, { preview }));
    }
  }

  protected photoError(photo: DraftPhoto): string {
    return PHOTO_ERRORS[photo.refused] ?? '';
  }

  protected picked(choice: Choice): void {
    this.draft.addTag({ type: choice.kind as PostTagType, id: choice.id!, title: choice.title, shareToken: null });
  }

  protected removeTag(tag: PostTag): void {
    this.draft.removeTag(tag);
    this.refusedTags.update((all) => all.filter((t) => t !== tag));
  }

  protected save(): Promise<void> {
    return this.run('save', async () => {
      if (await this.draft.save()) this.status.set('COMMUNITY.DRAFT_SAVED');
      else this.error.set('COMMUNITY.PHOTO_REFUSED');
    });
  }

  protected publish(): Promise<void> {
    if (this.draft.empty()) {
      this.error.set('COMMUNITY.EMPTY_POST');
      return Promise.resolve();
    }
    return this.run('publish', async () => {
      const post = await this.draft.publish();
      if (post) this.published(post);
      else this.error.set('COMMUNITY.PHOTO_REFUSED');
    });
  }

  private published(post: OwnPost): void {
    void this.router.navigate(post.hidden ? ['/account/posts'] : ['/community/posts', post.id], { replaceUrl: true });
  }

  private async run(what: 'save' | 'publish', action: () => Promise<void>): Promise<void> {
    if (this.working()) return;
    this.working.set(what);
    this.error.set('');
    this.status.set('');
    this.refusedTags.set([]);
    try {
      await action();
    } catch (err) {
      await this.refused(ApiError.from(err));
    } finally {
      this.working.set(null);
      // The page opened again finds the draft.
      const id = this.draft.id();
      if (id && !this.id() && this.router.url.startsWith('/account/posts/new')) this.location.replaceState(`/account/posts/${id}`);
    }
  }

  private async refused(e: ApiError): Promise<void> {
    if (e.code === 'NOT_FOUND') return this.somethingGone();
    if (e.code === 'GROUP_NOT_JOINED') this.loadGroups();
    if (e.code === 'VALIDATION_ERROR') {
      const tags = this.draft.tags();
      const refused = Object.keys(e.fields).flatMap((path) => tags[Number(/^tags\[(\d+)]/.exec(path)?.[1] ?? NaN)] ?? []);
      this.refusedTags.set(refused);
      this.error.set(refused.length ? 'COMMUNITY.TAG_REFUSED' : 'COMMUNITY.TEXT_REFUSED');
      return;
    }
    this.error.set(this.texts.of(e, TEXTS));
  }

  /** The draft waited too long or was deleted elsewhere, or its group was archived: the answer is the same. */
  private async somethingGone(): Promise<void> {
    const id = this.draft.id();
    const here = !id || (await firstValueFrom(this.community.myPost(id)).then(() => true, (err: unknown) => ApiError.from(err).status !== 404));
    if (here) {
      this.draft.groupId.set(null);
      this.loadGroups();
      this.error.set('COMMUNITY.GROUP_ARCHIVED');
    } else {
      this.draft.forget();
      this.error.set('COMMUNITY.DRAFT_GONE');
    }
  }

  /** For the route: with something not saved, the client says whether to lose it. */
  mayLeave(): boolean | Promise<boolean> {
    if (!this.unsaved()) return true;
    this.leave?.(false);
    this.leaving.set(true);
    return new Promise((resolve) => (this.leave = resolve));
  }

  protected left(yes: boolean): void {
    this.leaving.set(false);
    this.leave?.(yes);
    this.leave = null;
  }

  protected beforeUnload(event: BeforeUnloadEvent): void {
    if (this.unsaved()) event.preventDefault();
  }

  private unsaved(): boolean {
    return this.draft.changed() && !(this.draft.empty() && !this.draft.id());
  }
}
