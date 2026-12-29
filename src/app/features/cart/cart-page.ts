import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { CART_ERRORS, CartService, MAX_QUANTITY } from '@core/services/cart.service';
import { ErrorTexts } from '@core/api/error-texts';
import { Session } from '@core/auth/session';
import { CartAdjustment, CartLine } from '@core/models/commerce';
import { FormError } from '@shared/components/form-error/form-error';
import { Photo } from '@shared/components/photo';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { Approx } from '@shared/components/approx';

/** The cart, a visitor's (this browser) or a client's (the API), grouped by artisan. */
@Component({
  selector: 'app-cart-page',
  imports: [RouterLink, TranslatePipe, MadPipe, FormError, Photo, Approx],
  templateUrl: './cart-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CartPage implements OnInit {
  private readonly cartService = inject(CartService);
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  private readonly texts = inject(ErrorTexts);

  readonly cart = this.cartService.cart;
  readonly adjustments = signal<CartAdjustment[]>([]);
  readonly isLoading = signal(true);
  readonly busyLine = signal<string | null>(null);
  readonly error = signal('');
  readonly isClient = this.session.isClient;
  readonly signedInOther = computed(() => this.session.status() === 'signed-in' && !this.session.isClient());
  readonly hasProblem = computed(() => (this.cart()?.groups ?? []).some((g) => g.lines.some((l) => l.status !== 'AVAILABLE')));

  readonly maxQuantity = MAX_QUANTITY;

  ngOnInit(): void {
    this.adjustments.set(this.cartService.adjustments());
    this.cartService.adjustments.set([]);
    this.reload();
  }

  reload(): void {
    this.isLoading.set(true);
    this.error.set('');
    this.cartService.load().subscribe({
      next: () => this.isLoading.set(false),
      error: (err: unknown) => {
        this.isLoading.set(false);
        this.error.set(this.texts.of(err));
      },
    });
  }

  setQuantity(line: CartLine, quantity: number): void {
    const max = Math.min(MAX_QUANTITY, line.stock ?? MAX_QUANTITY);
    const next = Math.max(1, Math.min(quantity, max));
    if (next === line.quantity) return;
    this.change(line.productId, this.cartService.setQuantity(line.productId, next));
  }

  remove(line: CartLine): void {
    this.change(line.productId, this.cartService.remove(line.productId));
  }

  checkout(): void {
    if (!this.isClient()) {
      void this.router.navigate(['/login'], { queryParams: { next: '/checkout' } });
      return;
    }
    void this.router.navigate(['/checkout']);
  }

  dismissAdjustments(): void {
    this.adjustments.set([]);
  }

  private change(productId: string, call: ReturnType<CartService['remove']>): void {
    this.busyLine.set(productId);
    this.error.set('');
    call.subscribe({
      next: () => this.busyLine.set(null),
      error: (err: unknown) => {
        this.busyLine.set(null);
        // The cart as it is now, then why the change was refused.
        this.reload();
        this.error.set(this.texts.of(err, CART_ERRORS));
      },
    });
  }
}
