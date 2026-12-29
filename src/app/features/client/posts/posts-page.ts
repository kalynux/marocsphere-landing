import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { OwnPost } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { ConfirmDialog } from '@shared/components/confirm-dialog';
import { FormError } from '@shared/components/form-error/form-error';
import { ListFoot } from '@shared/components/list-foot';
import { Photo } from '@shared/components/photo';
import { AgoPipe } from '@shared/pipes/date-time.pipe';
import { LocalTextPipe } from '@shared/pipes/local-text.pipe';
import { pagedList } from '@shared/utils/paged-list';
import { NotFound } from '../../not-found/not-found';

type Status = OwnPost['status'];
const FILTERS: { status: Status | null; key: string }[] = [
  { status: null, key: 'COMMUNITY.ALL' },
  { status: 'DRAFT', key: 'COMMUNITY.DRAFTS' },
  { status: 'PUBLISHED', key: 'COMMUNITY.PUBLISHED' },
];

/** What I posted: drafts to finish, posts on the site, and those that were hidden, with the reason. */
@Component({
  selector: 'app-posts-page',
  imports: [RouterLink, TranslatePipe, AgoPipe, LocalTextPipe, ConfirmDialog, FormError, ListFoot, NotFound, Photo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
@if (off()) { <app-not-found /> } @else {
<div class="min-h-full w-full bg-background text-foreground font-sans">
  <div class="max-w-4xl mx-auto w-full p-5 lg:p-8 flex flex-col gap-6">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div class="flex flex-col gap-1">
        <h1 class="text-2xl lg:text-3xl font-heading font-bold">{{ 'COMMUNITY.MY_POSTS' | translate }}</h1>
        <p class="text-sm text-muted-foreground">{{ 'COMMUNITY.MY_POSTS_SUBTITLE' | translate }}</p>
      </div>
      <a routerLink="/account/posts/new" class="px-5 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2"><iconify-icon icon="lucide:plus"></iconify-icon> {{ 'COMMUNITY.NEW_POST' | translate }}</a>
    </header>
    <div class="flex flex-wrap gap-2 text-sm font-semibold" role="group" [attr.aria-label]="'COMMUNITY.WHICH' | translate">
      @for (f of filters; track f.key) {
      <button type="button" (click)="show(f.status)" [attr.aria-pressed]="status() === f.status" class="px-4 py-2 rounded-full border"
        [class]="status() === f.status ? 'bg-foreground text-background border-foreground' : 'border-border hover:border-primary'">{{ f.key | translate }}</button>
      }
    </div>
    <app-form-error [text]="error()" />

    @if (list.empty()) {
    <div class="p-10 rounded-3xl bg-card border border-border text-center flex flex-col items-center gap-3">
      <iconify-icon icon="lucide:camera" class="text-4xl text-muted-foreground"></iconify-icon>
      <p class="font-semibold">{{ (status() === 'DRAFT' ? 'COMMUNITY.NO_DRAFT' : 'COMMUNITY.NO_POST') | translate }}</p>
    </div>
    }
    <ul class="flex flex-col gap-3">
      @for (p of list.items(); track p.id) {
      <li class="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3">
        <div class="flex items-start gap-3">
          @if (p.images[0]; as photo) { <app-photo [sizes]="photo.sizes" [url]="photo.url" width="64px" noStandIn class="w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-muted" /> }
          <div class="flex-1 min-w-0 flex flex-col gap-1">
            <p class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span class="px-2 py-0.5 rounded-full font-semibold" [class]="p.hidden ? 'bg-amber-100 text-amber-900' : p.status === 'DRAFT' ? 'bg-muted text-foreground' : 'bg-emerald-50 text-emerald-800'">{{ (p.hidden ? 'COMMUNITY.IS_HIDDEN' : p.status === 'DRAFT' ? 'COMMUNITY.IS_DRAFT' : 'COMMUNITY.IS_ONLINE') | translate }}</span>
              <span>{{ p.publishedAt ?? p.createdAt | msAgo }}</span>
              @if (p.group; as g) { <span>· {{ g.name | msLocal }}</span> }
              @if (p.status === 'PUBLISHED') { <span class="inline-flex items-center gap-1">· <iconify-icon icon="mdi:heart" [attr.aria-label]="'COMMUNITY.LIKES' | translate" role="img"></iconify-icon> {{ p.likeCount }}</span> }
            </p>
            @if (p.text) { <p dir="auto" class="text-sm break-words whitespace-pre-line line-clamp-3">{{ p.text }}</p> }
            @else { <p class="text-sm text-muted-foreground">{{ (p.images.length ? 'COMMUNITY.PHOTOS_ONLY' : 'COMMUNITY.NOTHING_YET') | translate: { count: p.images.length } }}</p> }
          </div>
        </div>
        @if (p.hidden; as hidden) {
        <p class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
          {{ (hidden.automatic ? 'COMMUNITY.HIDDEN_AUTOMATIC' : 'COMMUNITY.HIDDEN_BY_STAFF') | translate }}
          @if (hidden.reason) { <span class="block mt-1 break-words" dir="auto">{{ hidden.reason }}</span> }
        </p>
        }
        <div class="flex flex-wrap gap-2 text-sm font-semibold">
          @if (p.status === 'DRAFT') { <a [routerLink]="['/account/posts', p.id]" class="px-4 py-2 rounded-xl border border-primary text-primary">{{ 'COMMUNITY.CONTINUE' | translate }}</a> }
          @else if (!p.hidden) { <a [routerLink]="['/community/posts', p.id]" class="px-4 py-2 rounded-xl border border-border hover:bg-muted">{{ 'COMMUNITY.OPEN' | translate }}</a> }
          <button type="button" (click)="deleting.set(p)" class="px-4 py-2 rounded-xl text-red-700 hover:bg-red-50">{{ 'COMMUNITY.DELETE' | translate }}</button>
        </div>
      </li>
      }
    </ul>
    <app-list-foot [list]="list" />
    <p class="text-sm"><a routerLink="/account/profile" [queryParams]="{ tab: 'blocked' }" class="underline font-semibold">{{ 'COMMUNITY.BLOCKED_PEOPLE' | translate }}</a></p>
  </div>
  @if (deleting(); as p) { <app-confirm-dialog [question]="(p.status === 'DRAFT' ? 'COMMUNITY.DELETE_DRAFT_QUESTION' : 'COMMUNITY.DELETE_QUESTION') | translate" yes="COMMUNITY.DELETE" (answer)="answered(p, $event)" /> }
</div>
}`,
})
export class PostsPage {
  private readonly community = inject(CommunityService);
  private readonly platform = inject(PlatformService);
  private readonly texts = inject(ErrorTexts);

  protected readonly filters = FILTERS;
  protected readonly status = signal<Status | null>(null);
  protected readonly list = pagedList<OwnPost>((page) => this.community.myPosts({ status: this.status(), page, limit: 20 }), (post) => post.id);
  protected readonly off = computed(() => this.platform.communityOff() || this.list.code() === 'COMMUNITY_DISABLED');
  protected readonly deleting = signal<OwnPost | null>(null);
  protected readonly error = signal('');

  constructor() {
    this.list.reload();
  }

  protected show(status: Status | null): void {
    this.status.set(status);
    this.list.reload();
  }

  protected answered(post: OwnPost, yes: boolean): void {
    this.deleting.set(null);
    if (!yes) return;
    this.error.set('');
    const gone = () => this.list.drop((p) => p.id === post.id);
    this.community.removePost(post.id).subscribe({
      next: gone,
      error: (err: unknown) => (ApiError.from(err).code === 'NOT_FOUND' ? gone() : this.error.set(this.texts.of(err))),
    });
  }
}
