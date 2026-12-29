import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { OrdersService } from '@core/services/orders.service';
import { Order, OrderStatus } from '@core/models/commerce';
import { ListFoot } from '@shared/components/list-foot';
import { Photo } from '@shared/components/photo';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { orderStatusClasses } from '@shared/utils/status-styles';
import { fullName } from '@shared/utils/display.utils';
import { pagedList } from '@shared/utils/paged-list';

const PAGE_SIZE = 10;
const FILTERS: (OrderStatus | 'ALL')[] = ['ALL', 'AWAITING_PAYMENT', 'TO_SHIP', 'SHIPPED', 'DELIVERED', 'DELIVERY_FAILED', 'RETURNED', 'CANCELLED'];

/** My orders, one per artisan and checkout, newest first. */
@Component({
  selector: 'app-orders-page',
  imports: [RouterLink, TranslatePipe, MadPipe, DateTimePipe, ListFoot, Photo],
  templateUrl: './orders-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class OrdersPage implements OnInit {
  private readonly orders = inject(OrdersService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly filters = FILTERS;
  readonly filter = signal<OrderStatus | 'ALL'>('ALL');
  readonly list = pagedList<Order>((page) => {
    const status = this.filter();
    return this.orders.orders({ page, limit: PAGE_SIZE, status: status === 'ALL' ? undefined : status });
  });
  readonly statusClasses = orderStatusClasses;
  readonly fullName = fullName;

  ngOnInit(): void {
    const f = this.route.snapshot.queryParamMap.get('status') as OrderStatus | null;
    if (f && FILTERS.includes(f)) this.filter.set(f);
    this.list.reload();
  }

  setFilter(f: OrderStatus | 'ALL'): void {
    if (f === this.filter()) return;
    this.filter.set(f);
    void this.router.navigate([], { queryParams: { status: f === 'ALL' ? null : f }, queryParamsHandling: 'merge', replaceUrl: true });
    this.list.reload();
  }

  itemCount(o: Order): number {
    return o.items.reduce((n, it) => n + it.quantity, 0);
  }
}
