import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { Session, dashboardUrl, isExternal } from '@core/auth/session';
import { CatalogService } from '@core/services/catalog.service';
import { CartService } from '@core/services/cart.service';
import { Account, CooperativeSummary, RegisterRequest } from '@core/models/account';

type Role = 'CLIENT' | 'ARTISAN';

/** Lower case, no accents, no punctuation: how the API compares cooperative names (D-37). */
function normalise(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

@Component({
  selector: 'app-sign-up',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe],
  templateUrl: './sign-up.html',
  styleUrls: ['./sign-up.css'],
})
export class SignUp {
  private readonly fb = inject(FormBuilder);
  private readonly session = inject(Session);
  private readonly catalog = inject(CatalogService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);

  readonly selectedRole = signal<Role>('CLIENT');
  readonly selectedLanguage = signal<string>('fr');
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  /** `found`: an existing cooperative is used; `new`: it is created with the account (D-37). */
  readonly cooperativeCheckStatus = signal<'idle' | 'checking' | 'found' | 'new'>('idle');
  readonly cooperativeFoundName = signal('');
  private foundCooperative: CooperativeSummary | null = null;

  readonly roles: Role[] = ['CLIENT', 'ARTISAN'];
  readonly languages = [
    { code: 'fr', name: 'Français' },
    { code: 'en', name: 'English' },
    { code: 'ar', name: 'العربية' },
    { code: 'es', name: 'Español' },
  ];
  readonly craftCategories = ['Tapis', 'Poterie', 'Maroquinerie', 'Bijouterie', 'Broderie', 'Menuiserie', 'Zellige', 'Autre'];

  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    // The API takes 8 to 72 characters.
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    phone: ['', Validators.maxLength(30)],
    nationality: ['', Validators.maxLength(80)],
    craftCategory: [''],
    city: ['', Validators.maxLength(80)],
    exportEligible: [false],
    independant: [true],
    cooperativeName: [''],
  });

  constructor() {
    effect(() => {
      const ctrl = this.form.controls.craftCategory;
      ctrl.setValidators(this.selectedRole() === 'ARTISAN' ? Validators.required : null);
      ctrl.updateValueAndValidity();
    });

    this.form.controls.cooperativeName.valueChanges
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        switchMap((name) => {
          const typed = name.trim();
          this.foundCooperative = null;
          if (!typed || this.isIndependant) {
            this.cooperativeCheckStatus.set('idle');
            return of(null);
          }
          this.cooperativeCheckStatus.set('checking');
          return this.catalog.cooperatives(typed).pipe(catchError(() => of([] as CooperativeSummary[])));
        }),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((results) => {
        if (results === null) return;
        const typed = normalise(this.form.controls.cooperativeName.value);
        const match = results.find((c) => normalise(c.name) === typed) ?? null;
        this.foundCooperative = match;
        this.cooperativeFoundName.set(match?.name ?? '');
        this.cooperativeCheckStatus.set(match ? 'found' : 'new');
      });
  }

  selectRole(role: Role): void {
    this.selectedRole.set(role);
    this.errorMessage.set('');
  }

  selectLanguage(code: string): void {
    this.selectedLanguage.set(code);
  }

  get isIndependant(): boolean {
    return this.form.controls.independant.value;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set(this.translate.instant('SIGNUP.ERROR_FORM'));
      return;
    }
    const v = this.form.getRawValue();
    const role = this.selectedRole();
    const request: RegisterRequest = {
      email: v.email.trim(),
      password: v.password,
      firstName: v.firstName.trim(),
      lastName: v.lastName.trim(),
      phone: v.phone.trim() || null,
      nationality: v.nationality.trim() || null,
      preferredLanguage: this.selectedLanguage(),
      role,
    };
    if (role === 'ARTISAN') {
      const cooperative = this.isIndependant ? '' : v.cooperativeName.trim();
      request.artisan = {
        craftCategory: v.craftCategory,
        city: v.city.trim() || null,
        exportEligible: v.exportEligible,
        cooperativeId: cooperative && this.foundCooperative ? this.foundCooperative.id : null,
        cooperativeName: cooperative && !this.foundCooperative ? cooperative : null,
      };
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.session.register(request).subscribe({
      next: (user) => this.signedUp(user),
      error: (e: unknown) => {
        this.isLoading.set(false);
        this.errorMessage.set(this.errorFor(ApiError.from(e)));
      },
    });
  }

  /** Sign-up signs the user in (D-50): straight on to their area. */
  private signedUp(user: Account): void {
    this.successMessage.set(this.translate.instant('SIGNUP.SUCCESS_CREATED'));
    if (user.role !== 'CLIENT') {
      const url = dashboardUrl(user.role);
      if (isExternal(url)) window.location.assign(url);
      else void this.router.navigateByUrl(url);
      return;
    }
    this.cart.mergeVisitorCart().pipe(catchError(() => of([]))).subscribe(() => {
      const next = this.route.snapshot.queryParamMap.get('next');
      const safe = next && next.startsWith('/') && !next.startsWith('//') ? next : '/account';
      void this.router.navigateByUrl(safe);
    });
  }

  private errorFor(error: ApiError): string {
    switch (error.code) {
      case 'AUTH_EMAIL_TAKEN':
        return this.translate.instant('SIGNUP.ERROR_EMAIL_TAKEN');
      case 'VALIDATION_ERROR': {
        const messages = Object.values(error.fields);
        return messages.length ? messages.join(' · ') : this.translate.instant('SIGNUP.ERROR_FORM');
      }
      case 'NETWORK_ERROR':
        return this.translate.instant('COMMON.ERROR_NETWORK');
      default:
        return this.translate.instant('SIGNUP.ERROR_REGISTRATION');
    }
  }
}
