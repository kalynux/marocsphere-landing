import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/** The stars somebody gave. */
@Component({
  selector: 'app-star-row',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<span class="inline-flex text-amber-500" role="img" [attr.aria-label]="'RATING.STARS_OF_FIVE' | translate: { count: rating() }">
    @for (star of [1, 2, 3, 4, 5]; track star) { <iconify-icon [icon]="star <= rating() ? 'mdi:star' : 'mdi:star-outline'"></iconify-icon> }
  </span>`,
})
export class StarRow {
  readonly rating = input.required<number>();
}
