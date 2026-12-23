import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ClientService } from '@core/services/client.service';
import { OrdersService } from '@core/services/orders.service';
import { CartService } from '@core/services/cart.service';
import { ApiError } from '@core/api/api-error';
import { Address } from '@core/models/account';
import { Quote } from '@core/models/commerce';
import { AddressForm } from '@shared/components/address-form/address-form';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { imageOr } from '@shared/utils/display.utils';

/**
 * Checkout, step 1: choose where to deliver, see the price with shipping per artisan, then place
 * the orders (one per artisan, one payment). Payment is step 2 (`/checkout/:checkoutId`).
 */
@Component({
  selector: 'app-checkout-page',
  imports: [RouterLink, TranslatePipe, MadPipe, AddressForm],
  templateUrl: './checkout-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CheckoutPage implements OnInit {
  private readonly client = inject(ClientService);
  private readonly orders = inject(OrdersService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  readonly addresses = signal<Address[]>([]);
  readonly selectedId = signal<string | null>(null);
  readonly addingAddress = signal(false);
  readonly quote = signal<Quote | null>(null);
  readonly loadingAddresses = signal(true);
  readonly quoting = signal(false);
  readonly placing = signal(false);
  readonly error = signal('');
  readonly canPlace = computed(() => !!this.quote()?.shippable && !!this.quote()?.quoteId && !this.quoting());
  readonly imageOr = imageOr;

  ngOnInit(): void {
    this.client.addresses().subscribe({
      next: (list) => {
        this.addresses.set(list);
        this.loadingAddresses.set(false);
        const chosen = list.find((a) => a.isDefault) ?? list[0];
        if (chosen?.id) this.select(chosen.id);
        else this.addingAddress.set(true);
      },
      error: () => {
        this.loadingAddresses.set(false);
        this.error.set('COMMON.ERROR_GENERIC');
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

  requote(): void {
    const id = this.selectedId();
    if (!id) return;
    this.quoting.set(true);
    this.error.set('');
    this.orders.quote(id).subscribe({
      next: (q) => {
        this.quote.set(q);
        this.quoting.set(false);
      },
      error: (err: unknown) => {
        this.quoting.set(false);
        this.quote.set(null);
        this.handle(err);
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
        if (code === 'CHECKOUT_QUOTE_EXPIRED' || code === 'CHECKOUT_QUOTE_STALE') {
          this.error.set('CHECKOUT.QUOTE_CHANGED');
          this.requote();
          return;
        }
        this.handle(err);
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

  private handle(err: unknown): void {
    switch (ApiError.from(err).code) {
      case 'CHECKOUT_CART_NOT_READY':
        this.error.set('CHECKOUT.CART_NOT_READY');
        break;
      case 'CHECKOUT_NOT_SHIPPABLE':
        this.error.set('CHECKOUT.NOT_SHIPPABLE');
        break;
      case 'NETWORK_ERROR':
        this.error.set('COMMON.ERROR_NETWORK');
        break;
      default:
        this.error.set('COMMON.ERROR_GENERIC');
    }
  }
}
