import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PagedList } from '@shared/utils/paged-list';
import { FormError } from './form-error/form-error';

/** Under a list: "loading", why it failed with "retry", or "load more". */
@Component({
  selector: 'app-list-foot',
  host: { class: 'block empty:hidden' },
  imports: [TranslatePipe, FormError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@let l = list();
    @if (l.error()) {
    <div class="space-y-2">
      <app-form-error [text]="l.error()" />
      <button type="button" (click)="l.retry()" class="px-4 py-2 rounded-xl bg-card border border-border text-sm font-semibold hover:bg-muted">{{ 'COMMON.RETRY' | translate }}</button>
    </div>
    } @else if (l.loading()) {
    <p class="p-6 text-center text-sm text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p>
    } @else if (l.hasMore()) {
    <div class="flex justify-center">
      <button type="button" (click)="l.more()" class="px-6 py-3 rounded-xl bg-card border border-border text-sm font-semibold hover:bg-muted transition-all">{{ 'COMMON.LOAD_MORE' | translate }}</button>
    </div>
    }`,
})
export class ListFoot {
  readonly list = input.required<Pick<PagedList<unknown>, 'error' | 'loading' | 'hasMore' | 'more' | 'retry'>>();
}
