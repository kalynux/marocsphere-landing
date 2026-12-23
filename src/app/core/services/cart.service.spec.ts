import { HttpErrorResponse } from '@angular/common/http';
import { PublicProduct } from '@core/models/catalog';
import { buildVisitorCart, cartErrorKey } from './cart.service';

function product(id: string, artisanId: string, sale: { price: number; stock: number; inStock: boolean } | null): PublicProduct {
  return {
    id,
    name: `Product ${id}`,
    coverUrl: null,
    artisan: { id: artisanId, firstName: 'A', lastName: artisanId, city: null, cooperativeName: null },
    sale,
  } as unknown as PublicProduct;
}

const item = (productId: string, quantity: number) => ({ productId, quantity, addedAt: '2027-01-01T10:00:00Z' });

describe('buildVisitorCart', () => {
  it('groups lines by artisan and adds up what can be bought', () => {
    const cart = buildVisitorCart(
      [item('p1', 2), item('p2', 1), item('p3', 1)],
      [product('p1', 'a1', { price: 10000, stock: 5, inStock: true }), product('p2', 'a2', { price: 2500, stock: 1, inStock: true }), product('p3', 'a1', { price: 500, stock: 3, inStock: true })],
    );
    expect(cart.groups.map((g) => g.artisan.id)).toEqual(['a1', 'a2']);
    expect(cart.groups[0].subtotal).toBe(20500);
    expect(cart.itemsSubtotal).toBe(23000);
    expect(cart.itemCount).toBe(4);
    expect(cart.lineCount).toBe(3);
    expect(cart.readyForCheckout).toBe(true);
  });

  it('gives each line the status the API would give, and is then not ready', () => {
    const cart = buildVisitorCart(
      [item('gone', 1), item('notForSale', 1), item('soldOut', 1), item('short', 4)],
      [null, product('notForSale', 'a1', null), product('soldOut', 'a1', { price: 100, stock: 0, inStock: false }), product('short', 'a1', { price: 100, stock: 2, inStock: true })],
    );
    const statuses = cart.groups.flatMap((g) => g.lines.map((l) => l.status));
    expect(statuses).toEqual(['UNAVAILABLE', 'UNAVAILABLE', 'OUT_OF_STOCK', 'NOT_ENOUGH_STOCK']);
    expect(cart.itemsSubtotal).toBe(0);
    expect(cart.readyForCheckout).toBe(false);
  });

  it('is not ready when empty', () => {
    expect(buildVisitorCart([], []).readyForCheckout).toBe(false);
  });
});

describe('cartErrorKey', () => {
  const apiError = (code: string, status: number) =>
    new HttpErrorResponse({ status, error: { success: false, error: { code, message: code, statusCode: status } } });

  it('names the cart problem', () => {
    expect(cartErrorKey(apiError('CART_NOT_ENOUGH_STOCK', 409))).toBe('CART.ERROR_STOCK');
    expect(cartErrorKey(apiError('CART_LINE_LIMIT_REACHED', 409))).toBe('CART.ERROR_LINES');
    expect(cartErrorKey(apiError('NOT_FOUND', 404))).toBe('CART.ERROR_GONE');
  });

  it('falls back on the network and generic errors', () => {
    expect(cartErrorKey(new HttpErrorResponse({ status: 0 }))).toBe('COMMON.ERROR_NETWORK');
    expect(cartErrorKey(new Error('boom'))).toBe('COMMON.ERROR_GENERIC');
  });
});
