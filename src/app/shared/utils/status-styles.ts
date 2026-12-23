import { OrderStatus, ReservationStatus } from '@core/models/commerce';

const GREEN = 'bg-emerald-50 text-emerald-700 border-emerald-200';
const AMBER = 'bg-amber-50 text-amber-700 border-amber-200';
const BLUE = 'bg-sky-50 text-sky-700 border-sky-200';
const RED = 'bg-red-50 text-red-700 border-red-200';
const GREY = 'bg-muted text-muted-foreground border-border';

/** Badge colours for a booking's status. */
export function bookingStatusClasses(status: ReservationStatus): string {
  switch (status) {
    case 'CONFIRMED': return GREEN;
    case 'COMPLETED': return BLUE;
    case 'PENDING_PAYMENT':
    case 'AWAITING_CONFIRMATION': return AMBER;
    case 'REJECTED':
    case 'NO_SHOW': return RED;
    default: return GREY;
  }
}

/** Badge colours for an order's status. */
export function orderStatusClasses(status: OrderStatus): string {
  switch (status) {
    case 'DELIVERED': return GREEN;
    case 'SHIPPED': return BLUE;
    case 'AWAITING_PAYMENT':
    case 'TO_SHIP': return AMBER;
    case 'DELIVERY_FAILED':
    case 'RETURNED': return RED;
    default: return GREY;
  }
}
