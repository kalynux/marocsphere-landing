import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { PostTag, PostTagType } from '@core/models/community';

export const TAG_ICONS: Record<PostTagType, string> = {
  LANDMARK: 'lucide:map-pin',
  GUIDE: 'lucide:compass',
  ARTISAN: 'lucide:hammer',
  EXPERIENCE: 'lucide:ticket',
  ITINERARY: 'lucide:map',
};
const PAGES: Record<PostTagType, string> = { LANDMARK: '/landmarks', GUIDE: '/guides', ARTISAN: '/artisans', EXPERIENCE: '/experiences', ITINERARY: '/trips' };

/** The page of what a post points at; `null` when it has none. */
export function tagLink(tag: PostTag): string[] | null {
  const id = tag.type === 'ITINERARY' ? tag.shareToken : tag.id;
  return id && PAGES[tag.type] ? [PAGES[tag.type], id] : null;
}

/** What a post points at, each opening its page. */
@Component({
  selector: 'app-post-tags',
  imports: [RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'block empty:hidden' },
  template: `@if (tags().length) {
    <ul class="flex flex-wrap gap-2 text-xs font-semibold" [attr.aria-label]="'COMMUNITY.TAGS' | translate">
      @for (tag of tags(); track tag.type + tag.id) {
      <li class="max-w-full"><a [routerLink]="tagLink(tag)" class="max-w-full inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted hover:text-primary">
        <iconify-icon [icon]="icons[tag.type]" class="shrink-0"></iconify-icon> <bdi class="truncate">{{ tag.title }}</bdi></a></li>
      }
    </ul>
    }`,
})
export class PostTags {
  readonly tags = input.required<PostTag[]>();
  protected readonly icons = TAG_ICONS;
  protected readonly tagLink = tagLink;
}
