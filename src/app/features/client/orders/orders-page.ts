import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { OrdersService } from '@core/services/orders.service';
import { Order, OrderStatus } from '@core/models/commerce';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { orderStatusClasses } from '@shared/utils/status-styles';
import { imageOr } from '@shared/utils/display.utils';

const PAGE_SIZE = 10;
const FILTERS: (OrderStatus | 'ALL')[] = ['ALL', 'AWAITING_PAYMENT', 'TO_SHIP', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

/** My orders, one per artisan and checkout, newest first. */
@Component({
  selector: 'app-orders-page',
  imports: [RouterLink, TranslatePipe, MadPipe, DateTimePipe],
  templateUrl: './orders-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class OrdersPage implements OnInit {
  private readonly orders = inject(OrdersService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly filters = FILTERS;
  readonly filter = signal<OrderStatus | 'ALL'>('ALL');
  readonly items = signal<Order[]>([]);
  readonly page = signal(1);
  readonly pages = signal(1);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly statusClasses = orderStatusClasses;
  readonly imageOr = imageOr;

  ngOnInit(): void {
    const f = this.route.snapshot.queryParamMap.get('status') as OrderStatus | null;
    if (f && FILTERS.includes(f)) this.filter.set(f);
    this.load(1);
  }

  setFilter(f: OrderStatus | 'ALL'): void {
    if (f === this.filter()) return;
    this.filter.set(f);
    void this.router.navigate([], { queryParams: { status: f === 'ALL' ? null : f }, queryParamsHandling: 'merge', replaceUrl: true });
    this.load(1);
  }

  load(page: number): void {
    this.loading.set(true);
    this.error.set(false);
    const status = this.filter() === 'ALL' ? undefined : this.filter();
    this.orders.orders({ page, limit: PAGE_SIZE, status }).subscribe({
      next: (res) => {
        this.items.set(page === 1 ? res.items : [...this.items(), ...res.items]);
        this.page.set(res.meta.page);
        this.pages.set(res.meta.pages);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  more(): void {
    if (this.page() < this.pages()) this.load(this.page() + 1);
  }

  itemCount(o: Order): number {
    return o.items.reduce((n, it) => n + it.quantity, 0);
  }
}
