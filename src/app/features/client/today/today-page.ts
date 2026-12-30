import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { of } from 'rxjs';
import { Session } from '@core/auth/session';
import { BookingsService } from '@core/services/bookings.service';
import { CatalogService } from '@core/services/catalog.service';
import { ClientService } from '@core/services/client.service';
import { DeparturesService } from '@core/services/departures.service';
import { MessagingService } from '@core/services/messaging.service';
import { OrdersService } from '@core/services/orders.service';
import { PlatformService } from '@core/services/platform.service';
import { DepartureState } from '@shared/components/departures/departure-state';
import { DatePipe, DateTimePipe } from '@shared/pipes/date-time.pipe';
import { valueOf } from '@shared/utils/resource';
import { daysBetween, inMorocco, momentsAhead, todos } from './trip';

/** The client's home: where their trip stands, what only they can do, and help at hand. It never asks them to buy. */
@Component({
  selector: 'app-today-page',
  imports: [RouterLink, TranslatePipe, DatePipe, DateTimePipe, DepartureState],
  templateUrl: './today-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class TodayPage {
  private readonly bookings = inject(BookingsService);
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);
  private readonly platform = inject(PlatformService);

  private readonly now = new Date();
  private readonly today = inMorocco(this.now).day;
  private readonly session = inject(Session);
  protected readonly name = computed(() => this.session.user()?.firstName ?? '');
  protected readonly assistantOn = computed(() => this.platform.known() && !this.platform.assistantOff());

  private readonly unpaid = rxResource({ stream: () => this.bookings.list({ status: 'PENDING_PAYMENT', limit: 50 }) });
  private readonly awaiting = rxResource({ stream: () => this.bookings.list({ status: 'AWAITING_CONFIRMATION', limit: 50 }) });
  private readonly confirmed = rxResource({ stream: () => this.bookings.list({ status: 'CONFIRMED', limit: 50 }) });
  private readonly orders = inject(OrdersService);
  private readonly bought = rxResource({ stream: () => this.orders.orders({ limit: 20 }) });
  private readonly departuresApi = inject(DeparturesService);
  private readonly joined = rxResource({ stream: () => this.departuresApi.mine() });
  private readonly messaging = inject(MessagingService);
  private readonly talks = rxResource({ stream: () => this.messaging.conversations({ limit: 20 }) });
  private readonly client = inject(ClientService);
  private readonly drafts = rxResource({ stream: () => this.client.itineraries({ limit: 3 }) });

  private readonly sources = [this.unpaid, this.awaiting, this.confirmed, this.bought, this.joined, this.talks, this.drafts];
  protected readonly loading = computed(() => this.sources.some((s) => s.isLoading()));
  /** Part of the trip could not be read: never say then that nothing waits. */
  protected readonly failed = computed(() => !this.loading() && this.sources.some((s) => s.error()));

  protected readonly moments = computed(() =>
    momentsAhead([...(valueOf(this.awaiting)?.items ?? []), ...(valueOf(this.confirmed)?.items ?? [])], valueOf(this.joined) ?? [], this.now),
  );
  protected readonly next = computed(() => this.moments().at(0) ?? null);
  protected readonly later = computed(() => this.moments().slice(1, 5));
  protected readonly todos = computed(() =>
    todos(valueOf(this.unpaid)?.items ?? [], valueOf(this.bought)?.items ?? [], valueOf(this.joined) ?? [], valueOf(this.talks)?.items ?? []),
  );
  protected readonly parcels = computed(() => (valueOf(this.bought)?.items ?? []).filter((o) => o.status === 'SHIPPED'));
  protected readonly itineraries = computed(() => valueOf(this.drafts)?.items ?? []);

  /** "Today", "tomorrow", "in 40 days"; a departure of several days can have started. */
  protected readonly wait = computed(() => {
    const next = this.next();
    if (!next) return null;
    const days = daysBetween(this.today, next.day);
    if (days < 0) return { key: 'TODAY.NOW', days };
    return { key: days === 0 ? 'TODAY.IS_TODAY' : days === 1 ? 'TODAY.IS_TOMORROW' : 'TODAY.IN_DAYS', days };
  });

  private readonly near = rxResource({
    params: () => this.next()?.city ?? undefined,
    stream: ({ params }) => (params ? this.catalog.landmarkPins({ zone: params }) : of([])),
  });
  /** Three places in the town they go to, free ones first. */
  protected readonly places = computed(() => {
    const rank = ['FREE', 'LOW', 'MEDIUM', 'HIGH'];
    return [...(valueOf(this.near) ?? [])].sort((a, b) => rank.indexOf(a.priceCategory) - rank.indexOf(b.priceCategory)).slice(0, 3);
  });

  protected readonly questions = computed(() =>
    this.next()?.city ? ['TODAY.ASK_SEE', 'TODAY.ASK_GO', 'TODAY.ASK_MANNERS'] : ['TODAY.ASK_PLAN', 'TODAY.ASK_LEARN', 'TODAY.ASK_KNOW'],
  );
  protected readonly question = signal('');

  protected readonly starts = [
    { key: 'TODAY.START_GROUP', path: '/departures', query: {}, icon: 'lucide:calendar' },
    { key: 'TODAY.START_LEARN', path: '/marketplace', query: { tab: 'products', offering: 'WORKSHOP' }, icon: 'lucide:handshake' },
    { key: 'TODAY.START_SEE', path: '/landmarks', query: {}, icon: 'lucide:landmark' },
  ];

  protected ask(text: string): void {
    const ask = text.trim();
    void this.router.navigate(['/account/guide'], ask ? { state: { ask } } : {});
  }

  protected retry(): void {
    for (const s of this.sources) if (s.error()) s.reload();
  }
}
