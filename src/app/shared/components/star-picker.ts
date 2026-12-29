import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, model, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

let groups = 0;

/** One to five stars to choose: radio buttons under the pictures, so the arrows and screen readers work. */
@Component({
  selector: 'app-star-picker',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<fieldset class="flex w-fit" (mouseleave)="hovered.set(0)">
    <legend class="sr-only">{{ 'RATING.YOUR_STARS' | translate }}</legend>
    @for (star of [1, 2, 3, 4, 5]; track star) {
    <label class="relative p-1 text-3xl leading-none rounded-lg cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-primary" (mouseenter)="hovered.set(star)">
      <input type="radio" class="sr-only" [name]="name" [value]="star" [checked]="value() === star" (change)="value.set(star)"
        [attr.aria-label]="'RATING.STARS_OF_FIVE' | translate: { count: star }" />
      <iconify-icon [icon]="star <= (hovered() || value()) ? 'mdi:star' : 'mdi:star-outline'" class="block text-amber-500"></iconify-icon>
    </label>
    }
  </fieldset>`,
})
export class StarPicker {
  /** 0: nothing chosen yet. */
  readonly value = model(0);
  protected readonly hovered = signal(0);
  protected readonly name = `stars-${++groups}`;
}
