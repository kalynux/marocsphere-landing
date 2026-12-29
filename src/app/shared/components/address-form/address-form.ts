import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ClientService } from '@core/services/client.service';
import { Session } from '@core/auth/session';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { Address, AddressRequest } from '@core/models/account';
import { FieldError } from '@shared/components/field-error/field-error';
import { FormError } from '@shared/components/form-error/form-error';
import { markRefused } from '@shared/utils/form-checks';
import { fullName } from '@shared/utils/display.utils';

/** The API keeps ten addresses per client. */
export const MAX_ADDRESSES = 10;

/** Countries offered; the checkout quote says which ones each artisan ships to. */
export const COUNTRY_CODES = ['MA', 'FR', 'ES', 'PT', 'IT', 'DE', 'BE', 'NL', 'LU', 'CH', 'AT', 'GB', 'IE', 'SE', 'DK', 'NO', 'US', 'CA', 'AE', 'SA', 'QA'];

/** Adds or edits one of the client's delivery addresses, and says when it is saved. */
@Component({
  selector: 'app-address-form',
  imports: [ReactiveFormsModule, TranslatePipe, FieldError, FormError],
  templateUrl: './address-form.html',
})
export class AddressForm {
  /** The address to edit; `null` adds one. */
  readonly address = input<Address | null>(null);
  readonly makeDefault = input(false);
  readonly saved = output<Address>();
  readonly cancelled = output<void>();

  private readonly client = inject(ClientService);
  private readonly session = inject(Session);
  private readonly translate = inject(TranslateService);
  private readonly fb = inject(FormBuilder);
  private readonly texts = inject(ErrorTexts);

  readonly countryCodes = COUNTRY_CODES;
  readonly saving = signal(false);
  readonly error = signal('');
  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.maxLength(30)]],
    line1: ['', [Validators.required, Validators.maxLength(200)]],
    line2: ['', [Validators.maxLength(200)]],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    postalCode: ['', [Validators.maxLength(20)]],
    countryCode: ['MA', [Validators.required]],
    isDefault: [false],
  });

  constructor() {
    effect(() => {
      const a = this.address();
      const user = this.session.user();
      this.form.reset(
        a
          ? {
              fullName: a.fullName,
              phone: a.phone,
              line1: a.line1,
              line2: a.line2 ?? '',
              city: a.city,
              postalCode: a.postalCode ?? '',
              countryCode: a.countryCode,
              isDefault: !!a.isDefault,
            }
          : {
              fullName: user ? fullName(user.firstName, user.lastName) : '',
              phone: user?.phone ?? '',
              line1: '',
              line2: '',
              city: '',
              postalCode: '',
              countryCode: 'MA',
              isDefault: this.makeDefault(),
            },
      );
    });
  }

  invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.invalid && c.touched;
  }

  countryName(code: string): string {
    try {
      return new Intl.DisplayNames([this.translate.getCurrentLang() || 'fr'], { type: 'region' }).of(code) ?? code;
    } catch {
      return code;
    }
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: AddressRequest = {
      fullName: v.fullName.trim(),
      phone: v.phone.trim(),
      line1: v.line1.trim(),
      line2: v.line2.trim() || null,
      city: v.city.trim(),
      postalCode: v.postalCode.trim() || null,
      countryCode: v.countryCode,
      isDefault: v.isDefault,
    };
    const id = this.address()?.id;
    this.saving.set(true);
    this.error.set('');
    (id ? this.client.updateAddress(id, body) : this.client.addAddress(body)).subscribe({
      next: (address) => {
        this.saving.set(false);
        this.saved.emit(address);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        markRefused(this.form, ApiError.from(err).fields);
        this.error.set(this.texts.of(err, { VALIDATION_ERROR: 'CLIENT_PROFILE.ERROR_FORM', CLIENT_ADDRESS_LIMIT_REACHED: 'CLIENT_PROFILE.ADDRESS_LIMIT' }));
      },
    });
  }
}
