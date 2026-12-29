import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { Session } from '@core/auth/session';
import { Post } from '@core/models/community';
import { injectNotFound } from '@core/seo/not-found';
import { SeoService } from '@core/seo/seo.service';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { PostCard, PostEnd } from '@shared/components/community/post-card';
import { FormError } from '@shared/components/form-error/form-error';
import { valueOf } from '@shared/utils/resource';
import { NotFound } from '../not-found/not-found';

/** The start of a text, on one line, for the preview of a shared link. */
export function startOf(text: string, length = 160): string {
  const line = text.replace(/\s+/g, ' ').trim();
  if (line.length <= length) return line;
  const cut = line.slice(0, length);
  const space = cut.lastIndexOf(' ');
  // Between two words, and never in the middle of an emoji.
  return `${(space > length / 2 ? cut.slice(0, space) : cut).replace(/[\uD800-\uDBFF]$/, '')}…`;
}

/** One post, what a shared link opens: server-rendered for the previews, never listed by search engines. */
@Component({
  selector: 'app-post-page',
  imports: [RouterLink, TranslatePipe, FormError, NotFound, PostCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  @if (off()) { <app-not-found /> } @else {
  <div class="min-h-full w-full bg-background text-foreground font-sans">
    <div class="max-w-2xl mx-auto px-4 py-8 flex flex-col gap-6">
      <a routerLink="/community" class="text-xs text-muted-foreground hover:text-primary flex items-center gap-1 w-fit">
        <iconify-icon icon="lucide:arrow-left" class="rtl:rotate-180"></iconify-icon> {{ 'COMMUNITY.TITLE' | translate }}
      </a>
      @if (missing()) {
      <div class="py-12 flex flex-col items-center gap-3 text-center">
        <iconify-icon icon="lucide:camera" class="text-4xl text-muted-foreground"></iconify-icon>
        <h1 class="text-lg font-semibold">{{ 'COMMUNITY.POST_GONE' | translate }}</h1>
        <a routerLink="/community" class="underline text-sm font-semibold">{{ 'COMMUNITY.SEE_ALL' | translate }}</a>
      </div>
      } @else if (post(); as p) {
      <h1 class="sr-only">{{ 'COMMUNITY.POST_OF' | translate: { name: p.author.name || ('COMMUNITY.A_TRAVELLER' | translate) } }}</h1>
      <app-post-card [post]="p" whole (ended)="ended($event)" />
      } @else if (failure()) {
      <app-form-error [text]="failure()" />
      <button type="button" (click)="read.reload()" class="self-start px-4 py-2 rounded-xl bg-card border border-border text-sm font-semibold hover:bg-muted">{{ 'COMMON.RETRY' | translate }}</button>
      } @else {
      <p class="p-6 text-center text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p>
      }
    </div>
  </div>
  }`,
})
export class PostPage {
  readonly id = input.required<string>();

  private readonly community = inject(CommunityService);
  private readonly session = inject(Session);
  private readonly platform = inject(PlatformService);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly texts = inject(ErrorTexts);
  private readonly translate = inject(TranslateService);
  private readonly notFound = injectNotFound();

  /** As a visitor on the server, then as the client who reads it. */
  protected readonly read = rxResource({
    params: () => ({ id: this.id(), client: this.session.isClient() }),
    stream: ({ params }) => this.community.post(params.id),
  });
  /** What was read stays while it is read again for the client. */
  protected readonly post = linkedSignal<{ id: string; post?: Post }, Post | null>({
    source: () => ({ id: this.id(), post: valueOf(this.read) }),
    computation: ({ id, post }, before) => post ?? (before?.source.id === id ? before.value : null),
  });
  private readonly ending = signal(false);
  private readonly refusal = computed(() => {
    const error = this.read.error();
    return error ? ApiError.from(error) : null;
  });
  protected readonly off = computed(() => this.platform.communityOff() || this.refusal()?.code === 'COMMUNITY_DISABLED');
  protected readonly missing = computed(() => this.ending() || this.refusal()?.status === 404);
  protected readonly failure = computed(() => (this.refusal() ? this.texts.of(this.refusal()) : ''));

  constructor() {
    effect(() => {
      this.id();
      this.ending.set(false);
    });
    effect(() => {
      this.translate.currentLang();
      const p = this.post();
      if (this.off()) return;
      if (this.missing()) return this.notFound();
      if (p) this.describe(p);
    });
  }

  private describe(p: Post): void {
    this.translate.get(['COMMUNITY.A_TRAVELLER', 'COMMUNITY.SUBTITLE']).subscribe((texts: Record<string, string>) => {
      const photo = p.images[0];
      const full = photo?.sizes?.full;
      this.seo.clearJsonLd();
      this.seo.apply({
        title: `${p.author.name || texts['COMMUNITY.A_TRAVELLER']} | MarocSphere`,
        description: p.text ? startOf(p.text) : texts['COMMUNITY.SUBTITLE'],
        path: `/community/posts/${p.id}`,
        image: full?.url ?? photo?.url,
        imageSize: full,
        type: 'article',
        noindex: true,
      });
    });
  }

  protected ended(end: PostEnd): void {
    if (end === 'missing') this.ending.set(true);
    else void this.router.navigate([end === 'deleted' ? '/account/posts' : '/community']);
  }
}
