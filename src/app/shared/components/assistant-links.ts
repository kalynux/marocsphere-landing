import { CUSTOM_ELEMENTS_SCHEMA, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AssistantLink } from '@core/models/engagement';
import { LocalTextPipe } from '@shared/pipes/local-text.pipe';
import { linkTarget } from '@shared/utils/assistant-links';

/** Below a reply of the assistant: what it can open, book or join (`docs/client/assistant.md`, `links`). */
@Component({
  selector: 'app-assistant-links',
  imports: [RouterLink, TranslatePipe, LocalTextPipe],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (targets().length) {
      <ul class="mt-2 flex flex-wrap gap-2">
        @for (t of targets(); track $index) {
          <li class="min-w-0 max-w-full">
            <a [routerLink]="t.to.path" [queryParams]="t.to.query" class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary text-primary text-xs font-semibold hover:bg-primary/5">
              <iconify-icon [icon]="t.to.icon" class="shrink-0"></iconify-icon>
              <span class="min-w-0 truncate">
                @if (t.to.label) { {{ t.to.label | translate }} } @else if (t.link.group) { {{ t.link.group.name | msLocal }} } @else { {{ t.link.name }}@if (t.link.city) { · {{ t.link.city }} } }
              </span>
            </a>
          </li>
        }
      </ul>
    }
  `,
})
export class AssistantLinks {
  /** Absent from an API older than this field. */
  readonly links = input<AssistantLink[] | undefined>();
  protected readonly targets = computed(() => (this.links() ?? []).flatMap((link) => {
    const to = linkTarget(link);
    return to ? [{ link, to }] : [];
  }));
}
