import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { Session } from '@core/auth/session';
import { Group } from '@core/models/community';
import { injectNotFound } from '@core/seo/not-found';
import { SeoService } from '@core/seo/seo.service';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { JoinButton } from '@shared/components/community/join-button';
import { PostFeed, postList } from '@shared/components/community/post-feed';
import { FormError } from '@shared/components/form-error/form-error';
import { Photo } from '@shared/components/photo';
import { LocalTextPipe, localText } from '@shared/pipes/local-text.pipe';
import { valueOf } from '@shared/utils/resource';
import { NotFound } from '../not-found/not-found';

/** An interest group and its posts (server-rendered). */
@Component({
  selector: 'app-group-page',
  imports: [RouterLink, TranslatePipe, FormError, JoinButton, LocalTextPipe, NotFound, Photo, PostFeed],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  @if (off()) { <app-not-found /> } @else {
  <div class="min-h-full w-full bg-background text-foreground font-sans">
    <div class="max-w-2xl mx-auto px-4 py-8 flex flex-col gap-6">
      <a routerLink="/community/groups" class="text-xs text-muted-foreground hover:text-primary flex items-center gap-1 w-fit">
        <iconify-icon icon="lucide:arrow-left" class="rtl:rotate-180"></iconify-icon> {{ 'COMMUNITY.GROUPS' | translate }}
      </a>
      @if (missing()) {
      <div class="py-12 flex flex-col items-center gap-3 text-center">
        <iconify-icon icon="lucide:users" class="text-4xl text-muted-foreground"></iconify-icon>
        <h1 class="text-lg font-semibold">{{ 'COMMUNITY.GROUP_GONE' | translate }}</h1>
        <a routerLink="/community/groups" class="underline text-sm font-semibold">{{ 'COMMUNITY.SEE_GROUPS' | translate }}</a>
      </div>
      } @else if (group(); as g) {
      <header class="bg-card border border-border rounded-3xl overflow-hidden shadow-sm">
        @if (g.cover; as cover) { <app-photo [sizes]="cover" [url]="cover.full.url" width="(min-width: 768px) 42rem, 100vw" first noStandIn class="aspect-[5/2] bg-muted" /> }
        <div class="p-5 flex flex-col gap-3">
          <h1 class="text-2xl sm:text-3xl font-heading font-bold break-words">{{ g.name | msLocal }}</h1>
          <p class="text-sm text-muted-foreground">{{ g.description | msLocal }}</p>
          <p class="text-xs text-muted-foreground">{{ 'COMMUNITY.MEMBERS' | translate: { count: g.memberCount } }} · {{ 'COMMUNITY.POSTS' | translate: { count: g.postCount } }}</p>
          <div class="flex flex-wrap items-start gap-3">
            @if (g.joined) {
            <a routerLink="/account/posts/new" [queryParams]="{ group: g.slug }" class="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2"><iconify-icon icon="lucide:pencil"></iconify-icon> {{ 'COMMUNITY.POST_HERE' | translate }}</a>
            }
            <app-join-button [group]="g" (changed)="changed($event)" />
          </div>
          @if (!g.joined) { <p class="text-xs text-muted-foreground">{{ 'COMMUNITY.JOIN_TO_POST' | translate }}</p> }
        </div>
      </header>
      <app-post-feed [list]="list">
        <p class="p-10 rounded-3xl bg-card border border-border text-center font-semibold">{{ 'COMMUNITY.NONE' | translate }}</p>
      </app-post-feed>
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
export class GroupPage {
  readonly slug = input.required<string>();

  private readonly community = inject(CommunityService);
  private readonly session = inject(Session);
  private readonly platform = inject(PlatformService);
  private readonly seo = inject(SeoService);
  private readonly texts = inject(ErrorTexts);
  private readonly translate = inject(TranslateService);
  private readonly notFound = injectNotFound();

  protected readonly read = rxResource({
    params: () => ({ slug: this.slug(), client: this.session.isClient() }),
    stream: ({ params }) => this.community.group(params.slug),
  });
  /** What was read stays while it is read again for the client. */
  protected readonly group = linkedSignal<{ slug: string; group?: Group }, Group | null>({
    source: () => ({ slug: this.slug(), group: valueOf(this.read) }),
    computation: ({ slug, group }, before) => group ?? (before?.source.slug === slug ? before.value : null),
  });
  protected readonly list = postList(computed(() => ({ groupId: this.slug() })));
  private readonly refusal = computed(() => {
    const error = this.read.error();
    return error ? ApiError.from(error) : null;
  });
  protected readonly off = computed(() => this.platform.communityOff() || this.refusal()?.code === 'COMMUNITY_DISABLED');
  protected readonly missing = computed(() => this.refusal()?.status === 404);
  protected readonly failure = computed(() => (this.refusal() ? this.texts.of(this.refusal()) : ''));

  constructor() {
    effect(() => {
      const lang = this.translate.currentLang();
      const g = this.group();
      if (this.off()) return;
      if (this.missing()) return this.notFound();
      if (!g) return;
      this.seo.clearJsonLd();
      this.seo.apply({
        title: `${localText(g.name, lang)} | MarocSphere`,
        description: localText(g.description, lang).slice(0, 160),
        path: `/community/groups/${g.slug}`,
        image: g.cover?.full.url,
        imageSize: g.cover?.full,
      });
    });
  }

  protected changed(group: Group | null): void {
    if (group) this.group.set(group);
    else this.read.reload();
  }
}
