import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ClientService } from '@core/services/client.service';
import { OrdersService } from '@core/services/orders.service';
import { CartService } from '@core/services/cart.service';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { Address } from '@core/models/account';
import { Quote } from '@core/models/commerce';
import { AddressForm, MAX_ADDRESSES } from '@shared/components/address-form/address-form';
import { FormError } from '@shared/components/form-error/form-error';
import { Photo } from '@shared/components/photo';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { Approx } from '@shared/components/approx';

const ERRORS: Record<string, string> = {
  CHECKOUT_CART_NOT_READY: 'CHECKOUT.CART_NOT_READY',
  CART_NOT_ENOUGH_STOCK: 'CHECKOUT.CART_NOT_READY',
  CHECKOUT_NOT_SHIPPABLE: 'CHECKOUT.NOT_SHIPPABLE',
  SHIPPING_UNAVAILABLE: 'CHECKOUT.SHIPPING_UNAVAILABLE',
  PAYMENT_UNAVAILABLE: 'CHECKOUT.PAYMENT_UNAVAILABLE',
  VALIDATION_ERROR: 'CHECKOUT.CHOOSE_ADDRESS',
};

/**
 * Checkout, step 1: choose where to deliver, see the price with shipping per artisan, then place
 * the orders (one per artisan, one payment). Payment is step 2 (`/checkout/:checkoutId`).
 */
@Component({
  selector: 'app-checkout-page',
  imports: [RouterLink, TranslatePipe, MadPipe, AddressForm, FormError, Photo, Approx],
  templateUrl: './checkout-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CheckoutPage implements OnInit {
  private readonly client = inject(ClientService);
  private readonly orders = inject(OrdersService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly texts = inject(ErrorTexts);

  readonly addresses = signal<Address[]>([]);
  readonly selectedId = signal<string | null>(null);
  readonly addingAddress = signal(false);
  readonly quote = signal<Quote | null>(null);
  readonly loadingAddresses = signal(true);
  readonly quoting = signal(false);
  readonly placing = signal(false);
  readonly error = signal('');
  readonly canPlace = computed(() => !!this.quote()?.shippable && !!this.quote()?.quoteId && !this.quoting());
  protected readonly maxAddresses = MAX_ADDRESSES;

  ngOnInit(): void {
    this.loadAddresses();
  }

  loadAddresses(): void {
    this.loadingAddresses.set(true);
    this.error.set('');
    this.client.addresses().subscribe({
      next: (list) => {
        this.addresses.set(list);
        this.loadingAddresses.set(false);
        const chosen = list.find((a) => a.isDefault) ?? list[0];
        if (chosen?.id) this.select(chosen.id);
        else this.addingAddress.set(true);
      },
      error: (err: unknown) => {
        this.loadingAddresses.set(false);
        this.error.set(this.texts.of(err));
      },
    });
  }

  select(id: string): void {
    this.selectedId.set(id);
    this.requote();
  }

  addressSaved(address: Address): void {
    this.addingAddress.set(false);
    this.addresses.update((list) => [...list.filter((a) => a.id !== address.id), address]);
    if (address.id) this.select(address.id);
  }

  /** Asks again for what failed. */
  retry(): void {
    if (this.selectedId()) this.requote();
    else this.loadAddresses();
  }

  requote(keepError = false): void {
    const id = this.selectedId();
    if (!id) return;
    this.quoting.set(true);
    if (!keepError) this.error.set('');
    this.orders.quote(id).subscribe({
      next: (q) => {
        this.quote.set(q);
        this.quoting.set(false);
      },
      error: (err: unknown) => {
        this.quoting.set(false);
        this.quote.set(null);
        this.error.set(this.texts.of(err, ERRORS));
      },
    });
  }

  place(): void {
    const quoteId = this.quote()?.quoteId;
    if (!quoteId || this.placing()) return;
    this.placing.set(true);
    this.error.set('');
    this.orders.checkout(quoteId).subscribe({
      next: (checkout) => {
        // The orders hold the products now: the cart is empty on the server.
        this.cart.load().subscribe({ error: () => undefined });
        void this.router.navigate(['/checkout', checkout.checkoutId]);
      },
      error: (err: unknown) => {
        this.placing.set(false);
        const code = ApiError.from(err).code;
        if (['CHECKOUT_QUOTE_EXPIRED', 'CHECKOUT_QUOTE_STALE', 'NOT_FOUND'].includes(code)) {
          this.error.set('CHECKOUT.QUOTE_CHANGED');
          this.requote(true);
          return;
        }
        this.error.set(this.texts.of(err, ERRORS));
      },
    });
  }

  countryName(code: string): string {
    try {
      return new Intl.DisplayNames([this.translate.getCurrentLang() || 'fr'], { type: 'region' }).of(code) ?? code;
    } catch {
      return code;
    }
  }
}
