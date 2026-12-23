import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { ClientService } from '@core/services/client.service';
import { BookingsService } from '@core/services/bookings.service';
import { OrdersService } from '@core/services/orders.service';
import { ReviewsService } from '@core/services/reviews.service';
import { Session } from '@core/auth/session';
import { ApiError } from '@core/api/api-error';
import { Address, ClientProfile } from '@core/models/account';
import { AddressForm } from '@shared/components/address-form/address-form';
import { OwnReview } from '@core/models/engagement';
import { formatDate, fullName, initials } from '@shared/utils/display.utils';

type ProfileTab = 'overview' | 'personal-info' | 'addresses' | 'security' | 'reviews';

/** The client's account: details, delivery addresses, password, reviews. */
@Component({
  selector: 'app-client-profile',
  imports: [RouterLink, TranslatePipe, ReactiveFormsModule, AddressForm],
  templateUrl: './client-profile.html',
  styleUrls: ['./client-profile.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ClientProfilePage implements OnInit {
  private readonly client = inject(ClientService);
  private readonly bookings = inject(BookingsService);
  private readonly orders = inject(OrdersService);
  private readonly reviewsService = inject(ReviewsService);
  private readonly session = inject(Session);
  private readonly fb = inject(FormBuilder);

  readonly languages = ['fr', 'en', 'ar', 'es'];
  readonly activeTab = signal<ProfileTab>('overview');
  readonly isLoading = signal(true);
  readonly loadError = signal(false);
  readonly profile = signal<ClientProfile | null>(null);
  readonly addresses = signal<Address[]>([]);
  readonly reviews = signal<OwnReview[]>([]);
  readonly stats = signal({ upcoming: 0, completed: 0, orders: 0, itineraries: 0 });
  readonly toast = signal('');
  readonly formError = signal('');
  readonly saving = signal(false);
  readonly editingAddressId = signal<string | 'new' | null>(null);
  readonly editingAddress = computed(() => this.addresses().find((a) => a.id === this.editingAddressId()) ?? null);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  readonly account = computed(() => this.session.user());
  readonly displayName = computed(() => {
    const a = this.account();
    return a ? fullName(a.firstName, a.lastName) : '';
  });
  readonly profileCompletion = computed(() => {
    const a = this.account();
    if (!a) return 0;
    const checks = [a.firstName, a.lastName, a.phone, a.nationality, a.preferredLanguage, this.addresses().length > 0];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  });
  readonly memberSince = computed(() => formatDate(this.account()?.createdAt));

  readonly personalForm = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    phone: ['', [Validators.maxLength(30)]],
    nationality: ['', [Validators.maxLength(60)]],
    preferredLanguage: ['fr'],
  });
  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirm: ['', [Validators.required]],
  });

  readonly initials = initials;
  readonly formatDate = formatDate;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.loadError.set(false);
    this.client.profile().subscribe({
      next: (p) => {
        this.profile.set(p);
        this.addresses.set(p.addresses);
        this.resetPersonal();
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.loadError.set(true);
      },
    });
    forkJoin({
      upcoming: this.bookings.list({ status: 'CONFIRMED', limit: 1 }),
      completed: this.bookings.list({ status: 'COMPLETED', limit: 1 }),
      orders: this.orders.orders({ limit: 1 }),
      itineraries: this.client.itineraries({ limit: 1 }),
    }).subscribe({
      next: (r) =>
        this.stats.set({
          upcoming: r.upcoming.meta.total,
          completed: r.completed.meta.total,
          orders: r.orders.meta.total,
          itineraries: r.itineraries.meta.total,
        }),
      error: () => undefined,
    });
    this.reviewsService.mine({ limit: 50 }).subscribe({ next: (r) => this.reviews.set(r.items), error: () => undefined });
  }

  setTab(tab: ProfileTab): void {
    this.activeTab.set(tab);
    this.formError.set('');
  }

  // ---- personal details ----

  resetPersonal(): void {
    const a = this.account();
    if (!a) return;
    this.personalForm.reset({
      firstName: a.firstName,
      lastName: a.lastName,
      phone: a.phone ?? '',
      nationality: a.nationality ?? '',
      preferredLanguage: a.preferredLanguage || 'fr',
    });
  }

  savePersonal(): void {
    if (this.personalForm.invalid || this.saving()) {
      this.personalForm.markAllAsTouched();
      return;
    }
    const v = this.personalForm.getRawValue();
    this.saving.set(true);
    this.formError.set('');
    this.client
      .updateAccount({
        firstName: v.firstName.trim(),
        lastName: v.lastName.trim(),
        phone: v.phone.trim() || null,
        nationality: v.nationality.trim() || null,
        preferredLanguage: v.preferredLanguage,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.showToast('CLIENT_PROFILE.UPDATE_SUCCESS');
        },
        error: (err: unknown) => this.failed(err),
      });
  }

  // ---- addresses ----

  editAddress(address: Address | null): void {
    this.formError.set('');
    this.editingAddressId.set(address?.id ?? 'new');
  }

  cancelAddress(): void {
    this.editingAddressId.set(null);
  }

  addressSaved(): void {
    this.editingAddressId.set(null);
    this.reloadAddresses();
    this.showToast('CLIENT_PROFILE.ADDRESS_SAVED');
  }

  removeAddress(address: Address): void {
    if (!address.id) return;
    this.client.removeAddress(address.id).subscribe({
      next: () => {
        this.reloadAddresses();
        this.showToast('CLIENT_PROFILE.ADDRESS_REMOVED');
      },
      error: (err: unknown) => this.failed(err),
    });
  }

  countryName(code: string): string {
    try {
      return new Intl.DisplayNames([this.account()?.preferredLanguage || 'fr'], { type: 'region' }).of(code) ?? code;
    } catch {
      return code;
    }
  }

  languageName(code: string): string {
    try {
      return new Intl.DisplayNames([code], { type: 'language' }).of(code) ?? code;
    } catch {
      return code;
    }
  }

  private reloadAddresses(): void {
    this.client.addresses().subscribe({ next: (list) => this.addresses.set(list) });
  }

  // ---- password ----

  changePassword(): void {
    const v = this.passwordForm.getRawValue();
    if (this.passwordForm.invalid || v.newPassword !== v.confirm) {
      this.passwordForm.markAllAsTouched();
      if (v.newPassword !== v.confirm) this.formError.set('CLIENT_PROFILE.PASSWORD_MISMATCH');
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    this.client.changePassword(v.currentPassword, v.newPassword).subscribe({
      next: () => {
        this.saving.set(false);
        this.passwordForm.reset();
        this.showToast('CLIENT_PROFILE.PASSWORD_CHANGED');
      },
      error: (err: unknown) => this.failed(err),
    });
  }

  // ---- reviews ----

  removeReview(review: OwnReview): void {
    this.reviewsService.remove(review.id).subscribe({
      next: () => this.reviews.update((list) => list.filter((r) => r.id !== review.id)),
      error: (err: unknown) => this.failed(err),
    });
  }

  reviewTargetLink(review: OwnReview): string[] {
    return [review.target.type === 'GUIDE' ? '/guides' : '/artisans', review.target.id];
  }

  // ---- helpers ----

  invalid(form: 'personal' | 'password', control: string): boolean {
    const group: AbstractControl = form === 'personal' ? this.personalForm : this.passwordForm;
    const c = group.get(control);
    return !!c && c.invalid && c.touched;
  }

  private failed(err: unknown): void {
    this.saving.set(false);
    const e = ApiError.from(err);
    if (e.code === 'AUTH_INVALID_CREDENTIALS' || e.code === 'AUTH_WRONG_PASSWORD') {
      this.formError.set('CLIENT_PROFILE.PASSWORD_WRONG');
    } else if (e.code === 'VALIDATION_ERROR') {
      this.formError.set('CLIENT_PROFILE.ERROR_FORM');
    } else if (e.code === 'NETWORK_ERROR') {
      this.formError.set('COMMON.ERROR_NETWORK');
    } else {
      this.formError.set('COMMON.ERROR_GENERIC');
    }
  }

  private showToast(key: string): void {
    this.toast.set(key);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(''), 4000);
  }
}
