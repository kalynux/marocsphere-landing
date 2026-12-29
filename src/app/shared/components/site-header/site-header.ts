import { CUSTOM_ELEMENTS_SCHEMA, Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Session, dashboardUrl } from '@core/auth/session';
import { CartService } from '@core/services/cart.service';
import { PlatformService } from '@core/services/platform.service';
import { LanguageSwitcherComponent } from '../language-switcher/language-switcher';
import { CurrencySwitcher } from '../currency-switcher';

/** The header of the public marketplace pages, for visitors and for roles other than CLIENT. */
@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive, TranslatePipe, LanguageSwitcherComponent, CurrencySwitcher],
  templateUrl: './site-header.html',
  styleUrls: ['./site-header.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SiteHeader {
  private readonly session = inject(Session);
  private readonly cart = inject(CartService);

  protected readonly communityOff = inject(PlatformService).communityOff;
  readonly cartCount = this.cart.itemCount;
  readonly menuOpen = signal(false);
  /** A signed-in artisan, guide or staff member: a link back to their dashboard. */
  readonly dashboard = computed(() => {
    const user = this.session.user();
    return user && user.role !== 'CLIENT' ? dashboardUrl(user.role) : null;
  });
  readonly signedOut = computed(() => this.session.status() !== 'signed-in');
}
