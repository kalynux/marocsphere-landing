import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { Session, dashboardUrl, isExternal } from '@core/auth/session';
import { ErrorTexts } from '@core/api/error-texts';
import { LanguageService } from '@core/i18n/language.service';
import { CRAFTS } from '@core/models/catalog';
import { CatalogService } from '@core/services/catalog.service';
import { CartService } from '@core/services/cart.service';
import { Account, CooperativeSummary, RegisterRequest } from '@core/models/account';
import { FieldError } from '@shared/components/field-error/field-error';
import { LanguageSwitcherComponent } from '@shared/components/language-switcher/language-switcher';
import { NEW_PASSWORD, markRefused } from '@shared/utils/form-checks';
import { WaitLock } from '@shared/utils/wait-lock';

type Role = RegisterRequest['role'];

/** What a guide may say they speak; the API takes ten languages at most. */
const SPOKEN = ['fr', 'en', 'ar', 'es', 'de', 'it', 'pt', 'nl', 'zh', 'ja'] as const;

/** Lower case, no accents, no punctuation: how the API compares cooperative names (D-37). */
function normalise(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

@Component({
  selector: 'app-sign-up',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, FieldError, LanguageSwitcherComponent],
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
  private readonly texts = inject(ErrorTexts);

  /** `?role=GUIDE`: from the page "Work with us". */
  readonly selectedRole = signal<Role>((['ARTISAN', 'GUIDE'] as const).find((r) => r === inject(ActivatedRoute).snapshot.queryParamMap.get('role')) ?? 'CLIENT');
  readonly selectedLanguage = signal<string>(inject(LanguageService).getCurrentLanguage());
  readonly spoken = signal<readonly string[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly emailTaken = signal(false);
  readonly created = signal(false);
  readonly lock = new WaitLock(inject(DestroyRef));

  /** `found`: an existing cooperative is used; `new`: it is created with the account (D-37). */
  readonly cooperativeCheckStatus = signal<'idle' | 'checking' | 'found' | 'new'>('idle');
  readonly cooperativeFoundName = signal('');
  private foundCooperative: CooperativeSummary | null = null;

  readonly roles: Role[] = ['CLIENT', 'ARTISAN', 'GUIDE'];
  readonly ROLE_KEYS: Record<Role, string> = { CLIENT: 'SIGNUP.ROLE_CLIENT', ARTISAN: 'SIGNUP.ROLE_ARTISAN', GUIDE: 'SIGNUP.ROLE_GUIDE' };
  readonly spokenLanguages = SPOKEN;
  readonly languages = [
    { code: 'fr', name: 'Français' },
    { code: 'en', name: 'English' },
    { code: 'ar', name: 'العربية' },
  ];
  readonly craftCategories = CRAFTS;

  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', NEW_PASSWORD],
    phone: ['', Validators.maxLength(30)],
    nationality: ['', Validators.maxLength(80)],
    craftCategory: [''],
    city: ['', Validators.maxLength(80)],
    exportEligible: [false],
    independant: [true],
    cooperativeName: ['', Validators.maxLength(120)],
  });

  constructor() {
    effect(() => {
      const ctrl = this.form.controls.craftCategory;
      ctrl.setValidators(this.selectedRole() === 'ARTISAN' ? Validators.required : null);
      ctrl.updateValueAndValidity();
    });

    this.form.controls.email.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.emailTaken.set(false));
    this.form.controls.independant.valueChanges.pipe(takeUntilDestroyed()).subscribe((alone) => {
      const name = this.form.controls.cooperativeName;
      name.setValidators(alone ? Validators.maxLength(120) : [Validators.required, Validators.maxLength(120)]);
      name.updateValueAndValidity();
    });

    this.form.controls.cooperativeName.valueChanges
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        switchMap((name) => {
          const typed = name.trim();
          this.foundCooperative = null;
          // The API refuses a search shorter than two letters or digits.
          if (normalise(typed).length < 2 || this.isIndependant) {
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

  toggleSpoken(code: string): void {
    this.spoken.update((list) => (list.includes(code) ? list.filter((c) => c !== code) : [...list, code]));
  }

  languageName(code: string): string {
    return new Intl.DisplayNames([this.translate.getCurrentLang() || 'fr'], { type: 'language' }).of(code) ?? code;
  }

  /** Keeps `?next=` when the visitor switches to the sign-in. */
  nextParams(): Record<string, string> | null {
    const next = this.next();
    return next ? { next } : null;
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
    if (this.isLoading() || this.lock.locked()) return;
    const role = this.selectedRole();
    // A visitor who filled in the artisan's part, then became a traveller, is not held by it.
    if (role !== 'ARTISAN') this.form.patchValue({ independant: true, cooperativeName: '' });
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('SIGNUP.ERROR_FORM');
      return;
    }
    const v = this.form.getRawValue();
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

    if (role === 'GUIDE') request.guide = { city: v.city.trim() || null, languages: [...this.spoken()] };

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.emailTaken.set(false);
    this.session.register(request).subscribe({
      next: (user) => this.signedUp(user),
      error: (e: unknown) => {
        this.isLoading.set(false);
        this.failed(ApiError.from(e));
      },
    });
  }

  /** Sign-up signs the user in (D-50): straight on to their area. */
  private signedUp(user: Account): void {
    this.created.set(true);
    if (user.role !== 'CLIENT') {
      const url = dashboardUrl(user.role);
      if (isExternal(url)) window.location.assign(url);
      else void this.router.navigateByUrl(url);
      return;
    }
    this.cart.mergeVisitorCart().pipe(catchError(() => of([]))).subscribe(() => {
      void this.router.navigateByUrl(this.next() ?? '/account');
    });
  }

  private next(): string | null {
    const next = this.route.snapshot.queryParamMap.get('next');
    return next && next.startsWith('/') && !next.startsWith('//') ? next : null;
  }

  private failed(e: ApiError): void {
    if (e.code === 'AUTH_EMAIL_TAKEN') {
      this.emailTaken.set(true);
      return;
    }
    if (e.code === 'RATE_LIMITED') this.lock.lock(e.retryAfterSeconds);
    if (e.code === 'VALIDATION_ERROR') {
      markRefused(this.form, e.fields, {
        'artisan.craftCategory': 'craftCategory',
        'artisan.city': 'city',
        'guide.city': 'city',
        'artisan.cooperativeName': 'cooperativeName',
        'artisan.cooperativeId': 'cooperativeName',
      });
    }
    this.errorMessage.set(this.texts.of(e, { VALIDATION_ERROR: 'SIGNUP.ERROR_FORM' }));
  }
}
