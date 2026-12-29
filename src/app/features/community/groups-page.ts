import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { Session } from '@core/auth/session';
import { Group } from '@core/models/community';
import { SeoService } from '@core/seo/seo.service';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { JoinButton } from '@shared/components/community/join-button';
import { FormError } from '@shared/components/form-error/form-error';
import { Photo } from '@shared/components/photo';
import { LocalTextPipe } from '@shared/pipes/local-text.pipe';
import { valueOf } from '@shared/utils/resource';
import { NotFound } from '../not-found/not-found';

/** Every interest group, in the order staff gave them (server-rendered). */
@Component({
  selector: 'app-groups-page',
  imports: [RouterLink, TranslatePipe, FormError, JoinButton, LocalTextPipe, NotFound, Photo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  @if (off()) { <app-not-found /> } @else {
  <div class="min-h-full w-full bg-background text-foreground font-sans">
    <div class="max-w-6xl mx-auto px-4 lg:px-8 py-8 flex flex-col gap-6">
      <a routerLink="/community" class="text-xs text-muted-foreground hover:text-primary flex items-center gap-1 w-fit">
        <iconify-icon icon="lucide:arrow-left" class="rtl:rotate-180"></iconify-icon> {{ 'COMMUNITY.TITLE' | translate }}
      </a>
      <header class="flex flex-col gap-1">
        <h1 class="text-3xl font-heading font-bold">{{ 'COMMUNITY.GROUPS_TITLE' | translate }}</h1>
        <p class="text-sm text-muted-foreground max-w-2xl">{{ 'COMMUNITY.GROUPS_SUBTITLE' | translate }}</p>
      </header>
      @if (groups(); as all) {
      <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        @for (g of all; track g.id) {
        <li class="bg-card border border-border rounded-3xl overflow-hidden shadow-sm flex flex-col">
          <a [routerLink]="['/community/groups', g.slug]" class="flex-1 flex flex-col hover:text-primary">
            @if (g.cover; as cover) { <app-photo [sizes]="cover" [url]="cover.full.url" noStandIn class="aspect-[2/1] bg-muted" /> }
            <span class="p-5 pb-0 flex flex-col gap-1">
              <span class="font-heading font-bold text-lg">{{ g.name | msLocal }}</span>
              <span class="text-sm text-muted-foreground">{{ g.description | msLocal }}</span>
              <span class="text-xs text-muted-foreground mt-1">{{ 'COMMUNITY.MEMBERS' | translate: { count: g.memberCount } }} · {{ 'COMMUNITY.POSTS' | translate: { count: g.postCount } }}</span>
            </span>
          </a>
          <app-join-button [group]="g" (changed)="changed(g, $event)" class="p-5" />
        </li>
        } @empty { <li class="p-10 text-center text-muted-foreground sm:col-span-2 lg:col-span-3">{{ 'COMMUNITY.NO_GROUPS' | translate }}</li> }
      </ul>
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
export class GroupsPage {
  private readonly community = inject(CommunityService);
  private readonly session = inject(Session);
  private readonly platform = inject(PlatformService);
  private readonly texts = inject(ErrorTexts);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);

  protected readonly read = rxResource({ params: () => ({ client: this.session.isClient() }), stream: () => this.community.groups() });
  /** What was read stays while it is read again for the client. */
  protected readonly groups = linkedSignal<Group[] | undefined, Group[] | null>({
    source: () => valueOf(this.read),
    computation: (groups, before) => groups ?? before?.value ?? null,
  });
  protected readonly failure = computed(() => (this.read.error() ? this.texts.of(this.read.error()) : ''));
  protected readonly off = computed(() => this.platform.communityOff() || (!!this.read.error() && ApiError.from(this.read.error()).code === 'COMMUNITY_DISABLED'));

  constructor() {
    effect(() => {
      this.translate.currentLang();
      if (this.off()) return;
      this.translate.get(['COMMUNITY.GROUPS_TITLE', 'COMMUNITY.GROUPS_SUBTITLE']).subscribe((texts: Record<string, string>) => {
        this.seo.clearJsonLd();
        this.seo.apply({ title: `${texts['COMMUNITY.GROUPS_TITLE']} | MarocSphere`, description: texts['COMMUNITY.GROUPS_SUBTITLE'], path: '/community/groups' });
      });
    });
  }

  protected changed(old: Group, now: Group | null): void {
    this.groups.update((all) => (all ?? []).flatMap((g) => (g.id !== old.id ? [g] : now ? [now] : [])));
  }
}
