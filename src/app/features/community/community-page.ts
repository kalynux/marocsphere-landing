import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Session } from '@core/auth/session';
import { SeoService } from '@core/seo/seo.service';
import { PlatformService } from '@core/services/platform.service';
import { PostFeed, postList } from '@shared/components/community/post-feed';
import { NotFound } from '../not-found/not-found';

/** The travellers' moments, newest first (server-rendered). `?scope=MY_GROUPS`: those of the client's groups. */
@Component({
  selector: 'app-community-page',
  imports: [RouterLink, TranslatePipe, NotFound, PostFeed],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  @if (off()) { <app-not-found /> } @else {
  <div class="min-h-full w-full bg-background text-foreground font-sans">
    <div class="max-w-2xl mx-auto px-4 py-8 flex flex-col gap-6">
      <header class="flex flex-col gap-1">
        <h1 class="text-3xl font-heading font-bold">{{ 'COMMUNITY.TITLE' | translate }}</h1>
        <p class="text-sm text-muted-foreground">{{ 'COMMUNITY.SUBTITLE' | translate }}</p>
      </header>
      <div class="flex flex-wrap gap-3 text-sm font-semibold">
        <a routerLink="/account/posts/new" class="px-5 py-3 rounded-xl bg-primary text-primary-foreground inline-flex items-center gap-2"><iconify-icon icon="lucide:plus"></iconify-icon> {{ 'COMMUNITY.NEW_POST' | translate }}</a>
        <a routerLink="/community/groups" class="px-5 py-3 rounded-xl bg-card border border-border hover:border-primary inline-flex items-center gap-2"><iconify-icon icon="lucide:users"></iconify-icon> {{ 'COMMUNITY.GROUPS' | translate }}</a>
        <a routerLink="/community/travel" class="px-5 py-3 rounded-xl bg-card border border-border hover:border-primary inline-flex items-center gap-2"><iconify-icon icon="lucide:tent"></iconify-icon> {{ 'TRAVEL.TITLE' | translate }}</a>
      </div>
      @if (isClient()) {
      <nav class="flex gap-2 text-sm font-semibold" [attr.aria-label]="'COMMUNITY.WHICH' | translate">
        <a routerLink="/community" [attr.aria-current]="myGroups() ? null : 'page'" class="px-4 py-2 rounded-full border" [class]="myGroups() ? 'border-border hover:border-primary' : 'bg-foreground text-background border-foreground'">{{ 'COMMUNITY.ALL' | translate }}</a>
        <a routerLink="/community" [queryParams]="{ scope: 'MY_GROUPS' }" [attr.aria-current]="myGroups() ? 'page' : null" class="px-4 py-2 rounded-full border" [class]="myGroups() ? 'bg-foreground text-background border-foreground' : 'border-border hover:border-primary'">{{ 'COMMUNITY.MY_GROUPS' | translate }}</a>
      </nav>
      }
      <app-post-feed [list]="list">
        <div class="p-10 rounded-3xl bg-card border border-border text-center flex flex-col items-center gap-3">
          <iconify-icon icon="lucide:camera" class="text-4xl text-muted-foreground"></iconify-icon>
          <p class="font-semibold">{{ (myGroups() ? 'COMMUNITY.NONE_IN_MY_GROUPS' : 'COMMUNITY.NONE') | translate }}</p>
          @if (myGroups()) { <a routerLink="/community/groups" class="text-sm underline font-semibold">{{ 'COMMUNITY.SEE_GROUPS' | translate }}</a> }
        </div>
      </app-post-feed>
    </div>
  </div>
  }`,
})
export class CommunityPage {
  readonly scope = input<string>();

  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  private readonly platform = inject(PlatformService);
  protected readonly isClient = inject(Session).isClient;

  protected readonly myGroups = computed(() => this.isClient() && this.scope() === 'MY_GROUPS');
  protected readonly list = postList(computed(() => ({ scope: this.myGroups() ? 'MY_GROUPS' : undefined })));
  protected readonly off = computed(() => this.platform.communityOff() || this.list.code() === 'COMMUNITY_DISABLED');

  constructor() {
    effect(() => {
      this.translate.currentLang();
      if (this.off()) return;
      this.translate.get(['COMMUNITY.TITLE', 'COMMUNITY.SUBTITLE']).subscribe((texts: Record<string, string>) => {
        this.seo.clearJsonLd();
        this.seo.apply({ title: `${texts['COMMUNITY.TITLE']} | MarocSphere`, description: texts['COMMUNITY.SUBTITLE'], path: '/community' });
      });
    });
  }
}
