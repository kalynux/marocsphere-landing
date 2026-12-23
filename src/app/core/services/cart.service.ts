import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, catchError, forkJoin, map, of, tap } from 'rxjs';
import { Api } from '../api/api';
import { ApiError } from '../api/api-error';
import { Session } from '../auth/session';
import { Cart, CartAdjustment, CartGroup, CartLine, MergeResult } from '../models/commerce';
import { PublicProduct } from '../models/catalog';
import { CatalogService, enc } from './catalog.service';

const VISITOR_KEY = 'ms_visitor_cart';
/** The API's limits (cart README): 99 of a product, 50 products. */
export const MAX_QUANTITY = 99;
export const MAX_LINES = 50;

interface VisitorItem {
  productId: string;
  quantity: number;
  addedAt: string;
}

/**
 * The cart. A signed-in client's cart is the API's (`/api/client/cart`); a visitor's is kept in
 * this browser and handed over once, right after sign-in (`POST /api/client/cart/merge`). Both
 * are shown with the same {@link Cart} shape, so one page draws either.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly api = inject(Api);
  private readonly session = inject(Session);
  private readonly catalog = inject(CatalogService);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly cart = signal<Cart | null>(null);
  /** What the last merge changed, for the cart page to say once. */
  readonly adjustments = signal<CartAdjustment[]>([]);
  readonly itemCount = computed(() => this.cart()?.itemCount ?? this.visitorCount());
  private readonly visitorCount = signal(0);

  constructor() {
    if (this.browser) this.visitorCount.set(this.readVisitor().reduce((n, i) => n + i.quantity, 0));
  }

  /** True when the cart lives on the API (a signed-in client). */
  private get remote(): boolean {
    return this.session.isClient();
  }

  load(): Observable<Cart> {
    const request = this.remote ? this.api.get<Cart>('/client/cart') : this.visitorView();
    return request.pipe(tap((c) => this.cart.set(c)));
  }

  /** Adds `quantity` to what is already in the cart. */
  add(productId: string, quantity = 1): Observable<Cart> {
    const current = this.quantityOf(productId);
    return this.setQuantity(productId, Math.min(MAX_QUANTITY, current + quantity));
  }

  setQuantity(productId: string, quantity: number): Observable<Cart> {
    if (this.remote) {
      return this.api
        .put<Cart>(`/client/cart/items/${enc(productId)}`, { quantity })
        .pipe(tap((c) => this.cart.set(c)));
    }
    const items = this.readVisitor();
    const existing = items.find((i) => i.productId === productId);
    if (existing) existing.quantity = quantity;
    else items.push({ productId, quantity, addedAt: new Date().toISOString() });
    this.writeVisitor(items.slice(0, MAX_LINES));
    return this.load();
  }

  remove(productId: string): Observable<Cart> {
    if (this.remote) {
      return this.api.delete<Cart>(`/client/cart/items/${enc(productId)}`).pipe(tap((c) => this.cart.set(c)));
    }
    this.writeVisitor(this.readVisitor().filter((i) => i.productId !== productId));
    return this.load();
  }

  clear(): Observable<Cart> {
    if (this.remote) return this.api.delete<Cart>('/client/cart').pipe(tap((c) => this.cart.set(c)));
    this.writeVisitor([]);
    return this.load();
  }

  /**
   * Right after a client signs in: hands the visitor's cart to the API, once. Answers what could
   * not go in as it was (the page says so), and an empty list when there was nothing to hand over.
   */
  mergeVisitorCart(): Observable<CartAdjustment[]> {
    const items = this.readVisitor();
    if (!this.session.isClient()) return of([]);
    if (items.length === 0) return this.load().pipe(map(() => []));
    return this.api
      .post<MergeResult>('/client/cart/merge', {
        items: items.map(({ productId, quantity }) => ({ productId, quantity })),
      })
      .pipe(
        tap((result) => {
          this.writeVisitor([]);
          this.cart.set(result.cart);
          this.adjustments.set(result.adjustments);
        }),
        map((result) => result.adjustments),
      );
  }

  /** After logout the visible cart is the (empty) visitor cart again. */
  signedOut(): void {
    this.cart.set(null);
    this.adjustments.set([]);
  }

  quantityOf(productId: string): number {
    if (this.remote) {
      for (const g of this.cart()?.groups ?? []) {
        const line = g.lines.find((l) => l.productId === productId);
        if (line) return line.quantity;
      }
      return 0;
    }
    return this.readVisitor().find((i) => i.productId === productId)?.quantity ?? 0;
  }

  // ── The visitor cart ──────────────────────────────────────────────────────

  private visitorView(): Observable<Cart> {
    const items = this.readVisitor();
    if (items.length === 0) return of(emptyCart());
    return forkJoin(
      items.map((i) => this.catalog.product(i.productId).pipe(catchError(() => of(null)))),
    ).pipe(map((products) => buildVisitorCart(items, products)));
  }

  private readVisitor(): VisitorItem[] {
    if (!this.browser) return [];
    try {
      const raw = JSON.parse(localStorage.getItem(VISITOR_KEY) ?? '[]') as unknown;
      return Array.isArray(raw)
        ? raw.filter(
            (i): i is VisitorItem =>
              typeof i?.productId === 'string' && Number.isInteger(i?.quantity) && i.quantity > 0,
          )
        : [];
    } catch {
      return [];
    }
  }

  private writeVisitor(items: VisitorItem[]): void {
    if (!this.browser) return;
    localStorage.setItem(VISITOR_KEY, JSON.stringify(items));
    this.visitorCount.set(items.reduce((n, i) => n + i.quantity, 0));
  }
}

export function emptyCart(): Cart {
  return {
    groups: [],
    lineCount: 0,
    itemCount: 0,
    itemsSubtotal: 0,
    currency: 'MAD',
    shippingFee: null,
    readyForCheckout: false,
    updatedAt: null,
  };
}

/** The visitor's cart in the API's shape, with the same line statuses the API would give. */
export function buildVisitorCart(items: VisitorItem[], products: (PublicProduct | null)[]): Cart {
  const groups = new Map<string, CartGroup>();
  let itemCount = 0;
  let subtotal = 0;
  let ready = items.length > 0;
  items.forEach((item, i) => {
    const p = products[i];
    const sale = p?.sale ?? null;
    const status: CartLine['status'] = !p || !sale
      ? 'UNAVAILABLE'
      : !sale.inStock
        ? 'OUT_OF_STOCK'
        : sale.stock < item.quantity
          ? 'NOT_ENOUGH_STOCK'
          : 'AVAILABLE';
    const lineTotal = status === 'AVAILABLE' && sale ? sale.price * item.quantity : null;
    if (status !== 'AVAILABLE') ready = false;
    const artisan = p?.artisan ?? { id: '', firstName: '', lastName: '', city: null, cooperativeName: null };
    const group = groups.get(artisan.id) ?? { artisan, lines: [], subtotal: 0 };
    group.lines.push({
      productId: item.productId,
      name: p?.name ?? '',
      coverUrl: p?.coverUrl ?? null,
      unitPrice: sale?.price ?? null,
      currency: 'MAD',
      quantity: item.quantity,
      lineTotal,
      stock: sale?.stock ?? null,
      status,
      addedAt: item.addedAt,
    });
    group.subtotal += lineTotal ?? 0;
    groups.set(artisan.id, group);
    itemCount += item.quantity;
    subtotal += lineTotal ?? 0;
  });
  return {
    groups: [...groups.values()],
    lineCount: items.length,
    itemCount,
    itemsSubtotal: subtotal,
    currency: 'MAD',
    shippingFee: null,
    readyForCheckout: ready,
    updatedAt: null,
  };
}

/** Translation key for a failed cart change. */
export function cartErrorKey(err: unknown): string {
  switch (ApiError.from(err).code) {
    case 'CART_NOT_ENOUGH_STOCK': return 'CART.ERROR_STOCK';
    case 'CART_LINE_LIMIT_REACHED': return 'CART.ERROR_LINES';
    case 'CART_PRODUCT_NOT_FOR_SALE': return 'CART.ERROR_NOT_FOR_SALE';
    case 'NOT_FOUND': return 'CART.ERROR_GONE';
    case 'NETWORK_ERROR': return 'COMMON.ERROR_NETWORK';
    default: return 'COMMON.ERROR_GENERIC';
  }
}
