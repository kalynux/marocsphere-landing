import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { catchError, of } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { Session, dashboardUrl, isExternal } from '@core/auth/session';
import { CartService } from '@core/services/cart.service';
import { ReviewsService } from '@core/services/reviews.service';
import { Account } from '@core/models/account';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
})
export class Login {
  private readonly fb = inject(FormBuilder);
  private readonly session = inject(Session);
  private readonly cart = inject(CartService);
  private readonly reviews = inject(ReviewsService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);

  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  /** Keeps `?next=` when the visitor switches to the sign-up form. */
  nextParams(): Record<string, string> | null {
    const next = this.next();
    return next ? { next } : null;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.isLoading.set(true);
    this.errorMessage.set('');
    const { email, password } = this.form.getRawValue();
    this.session.login(email.trim(), password).subscribe({
      next: (user) => this.signedIn(user),
      error: (e: unknown) => {
        this.isLoading.set(false);
        this.errorMessage.set(this.errorFor(ApiError.from(e)));
      },
    });
  }

  private signedIn(user: Account): void {
    if (user.role !== 'CLIENT') {
      // Artisans, guides and staff work in their own dashboard (D-36).
      const url = dashboardUrl(user.role);
      if (isExternal(url)) window.location.assign(url);
      else void this.router.navigateByUrl(url);
      return;
    }
    // The visitor's cart becomes the client's; problems (stock) show on the cart page.
    this.cart.mergeVisitorCart().pipe(catchError(() => of([]))).subscribe(() => {
      this.isLoading.set(false);
      void this.router.navigateByUrl(this.next() ?? '/account');
    });
    this.reviews.myPlatformReview().subscribe({
      next: (review) => {
        if (!review) this.reviews.promptPlatformReview.set(true);
      },
      error: () => {},
    });
  }

  /** A same-site path to come back to after signing in; anything else is ignored. */
  private next(): string | null {
    const next = this.route.snapshot.queryParamMap.get('next');
    return next && next.startsWith('/') && !next.startsWith('//') ? next : null;
  }

  private errorFor(error: ApiError): string {
    switch (error.code) {
      case 'AUTH_INVALID_CREDENTIALS':
      case 'VALIDATION_ERROR':
        return this.translate.instant('LOGIN.ERROR_INVALID_CREDENTIALS');
      case 'AUTH_ACCOUNT_SUSPENDED':
        return this.translate.instant('LOGIN.ERROR_SUSPENDED');
      case 'AUTH_ROLE_NO_DASHBOARD':
        return this.translate.instant('LOGIN.ERROR_NO_DASHBOARD');
      case 'NETWORK_ERROR':
        return this.translate.instant('COMMON.ERROR_NETWORK');
      default:
        return this.translate.instant('COMMON.ERROR_GENERIC');
    }
  }
}
