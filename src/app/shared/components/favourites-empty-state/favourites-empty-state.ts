import { Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'favourites-empty-state',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './favourites-empty-state.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class FavouritesEmptyState {
  readonly title = input<string>('');
  readonly message = input<string>('');
}
