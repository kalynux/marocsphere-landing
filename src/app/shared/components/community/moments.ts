import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, PLATFORM_ID, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Session } from '@core/auth/session';
import { PostTagType } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { PlatformService } from '@core/services/platform.service';
import { Photo } from '../photo';
import { AgoPipe } from '../../pipes/date-time.pipe';
import { valueOf } from '../../utils/resource';

/** The last posts of travellers that point at this page's item. Nothing when there is none, or when they cannot be read. */
@Component({
  selector: 'app-moments',
  imports: [RouterLink, TranslatePipe, AgoPipe, Photo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'block empty:hidden' },
  template: `@if (posts().length) {
    <section>
      <h2 class="font-heading font-bold text-lg mb-3">{{ 'COMMUNITY.TITLE' | translate }}</h2>
      <ul class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
        @for (p of posts(); track p.id) {
        <li class="min-w-0">
          <a [routerLink]="['/community/posts', p.id]" class="h-full flex sm:flex-col bg-card border border-border rounded-2xl overflow-hidden hover:border-primary">
            @if (p.images[0]; as photo) {
            <span class="relative block shrink-0 w-28 sm:w-full min-h-28 sm:aspect-[4/3] bg-muted"><app-photo [sizes]="photo.sizes" [url]="photo.url" width="(min-width: 640px) 18rem, 7rem" noStandIn class="absolute inset-0" /></span>
            }
            <span class="min-w-0 flex-1 p-3 flex flex-col gap-1">
              @if (p.text) { <span dir="auto" class="line-clamp-3 break-words">{{ p.text }}</span> }
              <span class="mt-auto text-xs text-muted-foreground flex items-center gap-1.5">
                <bdi class="truncate">{{ p.author.name || ('COMMUNITY.A_TRAVELLER' | translate) }}</bdi><span class="shrink-0">· {{ p.publishedAt | msAgo }}</span>
              </span>
            </span>
          </a>
        </li>
        }
      </ul>
    </section>
    }`,
})
export class Moments {
  readonly of = input.required<PostTagType>();
  readonly id = input.required<string>();

  private readonly community = inject(CommunityService);
  private readonly session = inject(Session);
  private readonly platform = inject(PlatformService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Asked once it is known who reads: a client does not see the people they blocked. */
  private readonly page = rxResource({
    params: () =>
      this.isBrowser && this.session.status() !== 'unknown' && this.platform.known() && !this.platform.communityOff()
        ? { tagType: this.of(), tagId: this.id(), limit: 3 }
        : undefined,
    stream: ({ params }) => this.community.posts(params),
  });
  protected readonly posts = computed(() => valueOf(this.page)?.items ?? []);
}
