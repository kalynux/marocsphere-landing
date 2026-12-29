import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { catchError, of } from 'rxjs';
import { dashboardUrl, isExternal } from '@core/auth/session';
import { CartService } from '@core/services/cart.service';
import { Account } from '@core/models/account';
import { LanguageSwitcherComponent } from '@shared/components/language-switcher/language-switcher';
import { SignInForm } from '@shared/components/sign-in-form/sign-in-form';

@Component({
  selector: 'app-login',
  imports: [RouterLink, TranslatePipe, SignInForm, LanguageSwitcherComponent],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
})
export class Login {
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Keeps `?next=` when the visitor switches to the sign-up form. */
  nextParams(): Record<string, string> | null {
    const next = this.next();
    return next ? { next } : null;
  }

  signedIn(user: Account): void {
    if (user.role !== 'CLIENT') {
      // Artisans, guides and staff work in their own dashboard (D-36).
      const url = dashboardUrl(user.role);
      if (isExternal(url)) window.location.assign(url);
      else void this.router.navigateByUrl(url);
      return;
    }
    // The visitor's cart becomes the client's; problems (stock) show on the cart page.
    this.cart.mergeVisitorCart().pipe(catchError(() => of([]))).subscribe(() => {
      void this.router.navigateByUrl(this.next() ?? '/account');
    });
  }

  /** A same-site path to come back to after signing in; anything else is ignored. */
  private next(): string | null {
    const next = this.route.snapshot.queryParamMap.get('next');
    return next && next.startsWith('/') && !next.startsWith('//') ? next : null;
  }
}
