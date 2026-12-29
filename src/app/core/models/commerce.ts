import { Address } from './account';
import { ArtisanRef, Money, PhotoSizes } from './catalog';

// ── Payments ────────────────────────────────────────────────────────────────

export type PaymentStatus =
  | 'REQUIRES_PAYMENT'
  | 'AUTHORIZED'
  | 'CAPTURED'
  | 'CANCELLED'
  | 'FAILED'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED';

/** How to pay: `provider` is `stripe` or `fake` (the server's PAYMENT_PROVIDER). */
export interface PaymentRef {
  id: string;
  provider: 'stripe' | 'fake' | string;
  status: PaymentStatus;
  clientSecret: string | null;
}

export type FakeResult = 'SUCCEEDED' | 'FAILED' | 'CANCELED' | 'REQUIRES_ACTION';

// ── Cart ────────────────────────────────────────────────────────────────────

export type CartLineStatus = 'AVAILABLE' | 'NOT_ENOUGH_STOCK' | 'OUT_OF_STOCK' | 'UNAVAILABLE';

export interface CartLine {
  productId: string;
  name: string;
  coverUrl: string | null;
  coverSizes: PhotoSizes | null;
  unitPrice: Money | null;
  currency: string;
  quantity: number;
  lineTotal: Money | null;
  stock: number | null;
  status: CartLineStatus;
  addedAt: string;
}

export interface CartGroup {
  artisan: ArtisanRef;
  lines: CartLine[];
  subtotal: Money;
}

export interface Cart {
  groups: CartGroup[];
  lineCount: number;
  itemCount: number;
  itemsSubtotal: Money;
  currency: string;
  shippingFee: Money | null;
  readyForCheckout: boolean;
  updatedAt: string | null;
}

export interface CartAdjustment {
  productId: string;
  reason: 'PRODUCT_UNAVAILABLE' | 'OUT_OF_STOCK' | 'LINE_LIMIT_REACHED' | 'QUANTITY_REDUCED';
  quantity: number | null;
}

export interface MergeResult {
  cart: Cart;
  adjustments: CartAdjustment[];
}

// ── Checkout and orders ─────────────────────────────────────────────────────

export interface QuoteItem {
  productId: string;
  name: string;
  imageUrl: string | null;
  unitPrice: Money;
  quantity: number;
  lineTotal: Money;
  /** On each product that keeps the parcel from leaving, for that reason only. */
  problem: 'NO_CUSTOMS_DATA' | null;
}

export interface QuoteGroup {
  artisan: ArtisanRef;
  items: QuoteItem[];
  itemsSubtotal: Money;
  shippingFee: Money | null;
  service: string | null;
  estimatedDays: number | null;
  international: boolean;
  dutiesPaidByRecipient: boolean;
  problem: 'NO_PICKUP_ADDRESS' | 'NO_EXPORT' | 'NO_CUSTOMS_DATA' | null;
}

export interface Quote {
  quoteId: string | null;
  expiresAt: string | null;
  address: Address;
  groups: QuoteGroup[];
  itemsTotal: Money;
  shippingTotal: Money | null;
  total: Money | null;
  currency: string;
  shippable: boolean;
}

export type OrderStatus =
  | 'AWAITING_PAYMENT'
  | 'TO_SHIP'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'DELIVERY_FAILED'
  | 'RETURNED'
  | 'CANCELLED';

export type OrderPaymentStatus =
  | 'PENDING'
  | 'PAID'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED'
  | 'FAILED'
  | 'CANCELLED';

export type ShipmentStatus =
  | 'LABEL_CREATED'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'EXCEPTION'
  | 'RETURNED';

export interface TrackingEvent {
  status: ShipmentStatus;
  at: string;
  description: string | null;
  location: string | null;
}

export interface OrderItem {
  productId: string;
  name: string;
  imageUrl: string | null;
  unitPrice: Money;
  quantity: number;
  lineTotal: Money;
}

export interface Order {
  id: string;
  reference: string;
  checkoutId: string;
  artisan: ArtisanRef;
  items: OrderItem[];
  itemsSubtotal: Money;
  shippingFee: Money;
  total: Money;
  currency: string;
  shippingAddress: Address | null;
  shipping: { carrier: string; service: string; estimatedDays: number; international: boolean } | null;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  paymentDueBy: string | null;
  paidAt: string | null;
  shipBy: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  tracking: {
    carrier: string;
    service: string;
    trackingNumber: string;
    status: ShipmentStatus;
    events: TrackingEvent[];
    pickupDate: string | null;
  } | null;
  refundedAmount: Money;
  cancellationReason: string | null;
  cancelledBy: string | null;
  clientSecret: string | null;
  refunds: { amount: Money; reason: string; at: string }[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutPayment {
  paymentId: string;
  provider: string | null;
  status: PaymentStatus;
  clientSecret: string | null;
}

export interface Checkout {
  checkoutId: string;
  orders: Order[];
  total: Money;
  currency: string;
  paymentDueBy: string | null;
  payment: CheckoutPayment;
}

// ── Bookings ────────────────────────────────────────────────────────────────

export type OfferingType = 'WORKSHOP' | 'EXPERIENCE' | 'GUIDE';

export type ReservationStatus =
  | 'PENDING_PAYMENT'
  | 'AWAITING_CONFIRMATION'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'NO_SHOW'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED';

export interface Slot {
  startAt: string;
  endAt: string;
  capacity: number;
  seatsLeft: number;
}

export interface Slots {
  offeringType: OfferingType;
  offeringId: string;
  title: string;
  timezone: string;
  unit: 'PERSON' | 'HOUR';
  unitPrice: Money;
  currency: string;
  durationMinutes: number | null;
  capacity: number;
  minHours: number | null;
  maxHours: number | null;
  minNoticeHours: number;
  from: string;
  to: string;
  slots: Slot[];
  ranges: { startAt: string; endAt: string }[];
}

export interface BookingRequest {
  offeringType: OfferingType;
  offeringId: string;
  startAt: string;
  participants?: number;
  hours?: number;
  message?: string;
}

export interface Reservation {
  id: string;
  reference: string;
  offeringType: OfferingType;
  offeringId: string;
  status: ReservationStatus;
  startAt: string;
  endAt: string;
  timezone: string;
  participants: number;
  hours: number | null;
  title: string;
  unit: 'PERSON' | 'HOUR';
  unitPrice: Money;
  durationMinutes: number | null;
  amount: Money;
  currency: string;
  city: string | null;
  meetingPoint: string | null;
  meetingAddress: Address | null;
  /** `name`: `null` once their account is closed. `phone`: once the booking is confirmed, when they gave one. */
  provider: { type: 'ARTISAN' | 'GUIDE'; id: string; name: string | null; phone: string | null };
  message: string | null;
  paymentDueBy: string | null;
  confirmBy: string | null;
  rejectionReason: string | null;
  cancellationReason: string | null;
  cancelledBy: string | null;
  refundAmount: Money | null;
  /** While active: cancelling a confirmed booking before it is refunded in full, after it not at all. */
  freeCancelBy: string | null;
  payment: PaymentRef | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingCreated {
  reservation: Reservation;
  payment: PaymentRef;
}
