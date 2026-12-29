import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, booleanAttribute, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { ClientGate } from '@core/auth/client-gate';
import { Session } from '@core/auth/session';
import { Post } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { ConfirmDialog } from '../confirm-dialog';
import { FormError } from '../form-error/form-error';
import { Gallery } from '../gallery';
import { Photo } from '../photo';
import { ReportButton } from '../report-button';
import { AgoPipe } from '../../pipes/date-time.pipe';
import { LocalTextPipe } from '../../pipes/local-text.pipe';
import { avatarUrl } from '../../utils/display.utils';
import { PostTags } from './post-tags';

/** Why a post leaves the page. */
export type PostEnd = 'deleted' | 'missing' | 'blocked';

/** How many photos a card of the feed shows. */
const PHOTOS = 4;
/** Past this, a card shows the start of the text. */
const LONG = { characters: 420, lines: 8 };

/** A traveller's post and what can be done with it. `whole` on its own page. */
@Component({
  selector: 'app-post-card',
  imports: [RouterLink, TranslatePipe, AgoPipe, LocalTextPipe, ConfirmDialog, FormError, Gallery, Photo, PostTags, ReportButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'block min-w-0' },
  template: `
  @let p = post();
  <article class="bg-card border border-border rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col gap-3 text-start">
    <header class="flex items-center gap-3">
      <img [src]="avatarUrl(p.author.name)" alt="" class="w-10 h-10 shrink-0 rounded-full" />
      <div class="min-w-0 flex-1">
        <p class="font-semibold text-sm truncate"><bdi>{{ p.author.name || ('COMMUNITY.A_TRAVELLER' | translate) }}</bdi></p>
        <p class="text-xs text-muted-foreground">
          @if (whole()) { <span>{{ p.publishedAt | msAgo }}</span> }
          @else { <a [routerLink]="link()" class="hover:underline">{{ p.publishedAt | msAgo }}</a> }
          @if (p.group; as g) { · <a [routerLink]="['/community/groups', g.slug]" class="font-semibold text-primary hover:underline">{{ g.name | msLocal }}</a> }
        </p>
      </div>
    </header>

    @if (p.text) {
    <p dir="auto" class="text-sm leading-relaxed whitespace-pre-wrap break-words" [class.line-clamp-8]="long()">{{ p.text }}</p>
    @if (long()) { <a [routerLink]="link()" class="self-start text-sm font-semibold underline">{{ 'COMMON.READ_MORE' | translate }}</a> }
    }

    @if (p.images.length && whole()) {
    <app-gallery [images]="p.images" [alt]="'COMMUNITY.PHOTO_OF' | translate: { name: p.author.name || ('COMMUNITY.A_TRAVELLER' | translate) }" shape="aspect-[4/3]" width="(min-width: 768px) 42rem, 100vw" noStandIn />
    } @else if (p.images.length) {
    <a [routerLink]="link()" class="grid gap-1 rounded-2xl overflow-hidden" [class.grid-cols-2]="p.images.length > 1" [attr.aria-label]="'COMMUNITY.SEE_PHOTOS' | translate: { count: p.images.length }">
      @for (img of photos(); track img.id) {
      <span class="relative block bg-muted" [class]="p.images.length === 1 ? 'aspect-[4/3]' : photos().length === 3 && $first ? 'col-span-2 aspect-[2/1]' : 'aspect-square'">
        <app-photo [sizes]="img.sizes" [url]="img.url" [width]="p.images.length === 1 ? '(min-width: 768px) 42rem, 100vw' : '(min-width: 768px) 21rem, 50vw'" noStandIn class="absolute inset-0" />
        @if ($last && p.images.length > photos().length) {
        <span class="absolute inset-0 bg-black/50 text-white text-2xl font-bold flex items-center justify-center" dir="ltr">+{{ p.images.length - photos().length }}</span>
        }
      </span>
      }
    </a>
    }

    <app-post-tags [tags]="p.tags" />

    <footer class="flex items-center gap-1 -mx-1 text-sm">
      <button type="button" (click)="like()" [attr.aria-pressed]="likes().liked" [attr.aria-label]="'COMMUNITY.LIKE' | translate: { count: likes().likeCount }"
        class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold hover:bg-muted" [class.text-primary]="likes().liked">
        <iconify-icon [icon]="likes().liked ? 'mdi:heart' : 'mdi:heart-outline'" class="text-xl"></iconify-icon> {{ likes().likeCount }}
      </button>
      <button type="button" (click)="share()" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold hover:bg-muted">
        <iconify-icon icon="lucide:share-2" class="text-lg"></iconify-icon> {{ 'COMMUNITY.SHARE' | translate }}
      </button>
      <span class="ms-auto flex items-center">
        @if (p.mine) {
        <button type="button" (click)="asking.set('delete')" [attr.aria-label]="'COMMUNITY.DELETE' | translate" [title]="'COMMUNITY.DELETE' | translate" class="p-2 rounded-lg text-muted-foreground hover:text-red-700 hover:bg-muted">
          <iconify-icon icon="lucide:trash-2"></iconify-icon>
        </button>
        } @else {
        @if (isClient()) {
        <button type="button" (click)="asking.set('block')" [attr.aria-label]="'COMMUNITY.BLOCK' | translate" [title]="'COMMUNITY.BLOCK' | translate" class="p-2 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted">
          <iconify-icon icon="lucide:user-x"></iconify-icon>
        </button>
        }
        <app-report-button itemType="POST" [itemId]="p.id" iconOnly />
        }
      </span>
    </footer>
    @if (copied()) { <p class="text-xs" role="status">{{ 'COMMUNITY.LINK_COPIED' | translate }}</p> }
    @if (linkShown()) { <input readonly dir="ltr" [value]="address()" [attr.aria-label]="'COMMUNITY.LINK' | translate" class="w-full px-3 py-2 rounded-xl border border-border bg-muted text-xs" /> }
    <app-form-error [text]="error()" />
  </article>
  @if (asking(); as asked) {
  <app-confirm-dialog [question]="(asked === 'delete' ? 'COMMUNITY.DELETE_QUESTION' : 'COMMUNITY.BLOCK_QUESTION') | translate: { name: p.author.name || ('COMMUNITY.A_TRAVELLER' | translate) }"
    [yes]="asked === 'delete' ? 'COMMUNITY.DELETE' : 'COMMUNITY.BLOCK'" (answer)="answered(asked, $event)" />
  }`,
})
export class PostCard {
  readonly post = input.required<Post>();
  readonly whole = input(false, { transform: booleanAttribute });
  readonly ended = output<PostEnd>();

  private readonly community = inject(CommunityService);
  private readonly gate = inject(ClientGate);
  private readonly texts = inject(ErrorTexts);
  protected readonly isClient = inject(Session).isClient;

  protected readonly avatarUrl = avatarUrl;
  protected readonly link = computed(() => ['/community/posts', this.post().id]);
  protected readonly photos = computed(() => this.post().images.slice(0, PHOTOS));
  protected readonly long = computed(() => {
    const text = this.post().text ?? '';
    return !this.whole() && (text.length > LONG.characters || text.split('\n').length > LONG.lines);
  });
  /** What the heart shows: at once what was pressed, then what the API counts. */
  protected readonly likes = linkedSignal(() => ({ liked: this.post().liked, likeCount: this.post().likeCount }));
  protected readonly asking = signal<'delete' | 'block' | null>(null);
  protected readonly error = signal('');
  protected readonly copied = signal(false);
  protected readonly linkShown = signal(false);
  private liking = false;

  protected address(): string {
    return `${location.origin}/community/posts/${this.post().id}`;
  }

  protected like(): void {
    this.error.set('');
    if (!this.gate.allow()) {
      if (this.gate.signedInOtherRole()) this.error.set('COMMON.CLIENTS_ONLY');
      return;
    }
    const known = this.likes();
    this.likes.set({ liked: !known.liked, likeCount: Math.max(0, known.likeCount + (known.liked ? -1 : 1)) });
    // Pressed again before the answer: `send` sees it when the answer comes.
    if (!this.liking) this.send(known);
  }

  /** `known`: what the API said last, put back when it refuses. */
  private send(known: { liked: boolean; likeCount: number }): void {
    const wanted = this.likes().liked;
    this.liking = true;
    this.community.setLike(this.post().id, wanted).subscribe({
      next: (answer) => {
        this.liking = false;
        if (this.likes().liked === wanted) this.likes.set(answer);
        else this.send(answer);
      },
      error: (err: unknown) => {
        this.liking = false;
        this.likes.set(known);
        this.refused(err);
      },
    });
  }

  protected share(): void {
    this.copied.set(false);
    this.linkShown.set(false);
    const url = this.address();
    if (!navigator.share) return this.copy(url);
    navigator.share({ url }).catch((e: unknown) => {
      // Closed without sharing.
      if ((e as Error | null)?.name !== 'AbortError') this.copy(url);
    });
  }

  private copy(url: string): void {
    const byHand = () => this.linkShown.set(true);
    if (!navigator.clipboard) return byHand();
    navigator.clipboard.writeText(url).then(() => this.copied.set(true), byHand);
  }

  protected answered(asked: 'delete' | 'block', yes: boolean): void {
    this.asking.set(null);
    if (!yes) return;
    this.error.set('');
    const id = this.post().id;
    if (asked === 'delete') {
      this.community.removePost(id).subscribe({ next: () => this.ended.emit('deleted'), error: (err: unknown) => this.refused(err) });
    } else {
      this.community.blockAuthor(id).subscribe({ next: () => this.ended.emit('blocked'), error: (err: unknown) => this.refused(err) });
    }
  }

  private refused(err: unknown): void {
    if (ApiError.from(err).code === 'NOT_FOUND') this.ended.emit('missing');
    else this.error.set(this.texts.of(err, { BLOCK_LIMIT_REACHED: 'COMMUNITY.BLOCK_LIMIT', BLOCK_NOT_ALLOWED: 'COMMUNITY.BLOCK_OWN', COMMUNITY_DISABLED: 'COMMUNITY.OFF' }));
  }
}
