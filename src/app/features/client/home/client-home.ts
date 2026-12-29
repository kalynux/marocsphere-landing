import {
  AfterViewChecked,
  AfterViewInit,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import type * as Leaflet from 'leaflet';
import { AssistantService } from '@core/services/assistant.service';
import { BookingsService } from '@core/services/bookings.service';
import { CatalogService } from '@core/services/catalog.service';
import { ClientService } from '@core/services/client.service';
import { PlatformService } from '@core/services/platform.service';
import { Session } from '@core/auth/session';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { AssistantConversation, AssistantMessage } from '@core/models/engagement';
import { LandmarkPin, PublicArtisan, PublicGuide } from '@core/models/catalog';
import { ItinerarySummary } from '@core/models/itinerary';
import { DashboardUiBridge } from '@shared/ui-bridge';
import { avatarUrl, escapeHtml, fullName } from '@shared/utils/display.utils';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { FormError } from '@shared/components/form-error/form-error';
import { Photo } from '@shared/components/photo';
import { ShareTrip } from '@shared/components/share-trip';
import { craftLabelKey } from '@shared/utils/catalog-labels';
import {
  Position,
  RouteStop,
  StreetLine,
  betweenDays,
  dayLines,
  directionsUrl,
  distanceLabel,
  durationLabel,
  fetchStreet,
  metresBetween,
  routeStops,
  tripDays,
} from '@shared/utils/place-route';

interface ChatLine {
  text: string;
  isTitle: boolean;
}

/** An artisan or a guide who agreed to be shown on the map. */
interface PersonPin {
  id: string;
  kind: 'ARTISAN' | 'GUIDE';
  name: string;
  craft: PublicArtisan['craftCategory'];
  city: string | null;
  latitude: number;
  longitude: number;
  directions: string | null;
  hours: string | null;
}
/** One more place to see, from OpenStreetMap: `assets/map/sights.json`, as rows. Shown as it is, by the owner's choice. */
type Sight = [name: string, category: string, city: string, latitude: number, longitude: number];
/** Below it, a town's points would cover one another. */
const SIGHTS_FROM_ZOOM = 12;
type MapKind = 'LANDMARK' | PersonPin['kind'];

const MARRAKECH: [number, number] = [31.6295, -7.9811];

/** The client's home: the AI travel assistant, saved itineraries, booking counts, the landmark map. */
@Component({
  selector: 'app-client-home',
  imports: [MadPipe, TranslatePipe, RouterLink, FormError, Photo, ShareTrip],
  templateUrl: './client-home.html',
  styleUrls: ['./client-home.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { '(document:click)': 'onDocumentClick()' },
})
export class ClientHome implements OnInit, AfterViewInit, AfterViewChecked, OnDestroy {
  private readonly assistant = inject(AssistantService);
  private readonly bookings = inject(BookingsService);
  private readonly catalog = inject(CatalogService);
  private readonly client = inject(ClientService);
  private readonly session = inject(Session);
  private readonly translate = inject(TranslateService);
  private readonly texts = inject(ErrorTexts);
  protected readonly platform = inject(PlatformService);
  /** The API refused: it was turned off since this page opened. */
  private readonly turnedOff = signal(false);
  protected readonly assistantOn = computed(() => this.platform.known() && !this.platform.assistantOff() && !this.turnedOff());
  protected readonly uiBridge = inject(DashboardUiBridge);

  @ViewChild('chatContainer') chatContainer?: ElementRef<HTMLDivElement>;
  @ViewChild('mapContainer') mapContainer?: ElementRef<HTMLDivElement>;

  /** What a client finds here while the assistant is off. */
  protected readonly links = [
    { path: '/marketplace', icon: 'lucide:compass', key: 'CLIENT_HEADER.MARKETPLACE' },
    { path: '/account/itineraries', icon: 'lucide:map', key: 'CLIENT.MY_ITINERARIES' },
    { path: '/landmarks', icon: 'lucide:landmark', key: 'LANDMARKS.TITLE' },
    { path: '/account/bookings', icon: 'lucide:calendar-check', key: 'BOOKINGS.TITLE' },
  ];
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly counts = signal({ total: 0, pending: 0, completed: 0 });
  readonly itineraries = signal<ItinerarySummary[]>([]);

  readonly conversations = signal<AssistantConversation[]>([]);
  readonly history = signal<'loading' | 'ready' | 'failed'>('loading');
  readonly activeConversationId = signal<string | null>(null);
  readonly chatMessages = signal<AssistantMessage[]>([]);
  readonly chatInput = signal('');
  readonly isSending = signal(false);
  readonly chatError = signal('');
  readonly savingItinerary = signal<string | null>(null);
  /** The trip whose sharing window is open. */
  readonly sharing = signal<{ id: string; token: string | null } | null>(null);
  sidebarOpen = false;
  readonly openMenuConvId = signal<string | null>(null);
  readonly renamingConvId = signal<string | null>(null);
  readonly renameValue = signal('');
  readonly confirmDeleteConvId = signal<string | null>(null);
  private shouldScroll = false;

  readonly isMapExpanded = signal(false);
  readonly landmarks = signal<LandmarkPin[]>([]);
  readonly selectedCategorie = signal<string | null>(null);
  readonly selectedZone = signal<string | null>(null);
  readonly people = signal<PersonPin[]>([]);
  /** What the map shows; `null`: everything. */
  readonly selectedKind = signal<MapKind | null>(null);
  readonly mapKinds: readonly { kind: MapKind; label: string }[] = [
    { kind: 'LANDMARK', label: 'CLIENT.MAP_KIND_LANDMARK' },
    { kind: 'ARTISAN', label: 'CLIENT.MAP_KIND_ARTISAN' },
    { kind: 'GUIDE', label: 'CLIENT.MAP_KIND_GUIDE' },
  ];
  readonly sights = signal<Sight[]>([]);
  readonly filteredSights = computed(() => {
    const category = this.selectedCategorie();
    const zone = this.selectedZone();
    return this.sights().filter(([, kind, city]) => (!category || kind === category) && (!zone || city === zone));
  });
  readonly showsLandmarks = computed(() => (this.selectedKind() ?? 'LANDMARK') === 'LANDMARK');
  /** Under the map, once the traveller asks for the artisans or the guides. */
  readonly listedPeople = computed(() => (this.showsLandmarks() ? [] : this.people().filter((p) => p.kind === this.selectedKind())));
  readonly landmarkSearch = signal('');
  readonly filteredLandmarks = computed(() => {
    const cat = this.selectedCategorie();
    const zone = this.selectedZone();
    const q = this.landmarkSearch().trim().toLowerCase();
    return this.landmarks().filter(
      (l) => (!cat || l.category === cat) && (!zone || l.zone === zone) && (!q || l.name.toLowerCase().includes(q)),
    );
  });
  readonly landmarkCategories = computed(() => [...new Set(this.landmarks().map((l) => l.category))].sort());
  readonly landmarkZones = computed(() =>
    [...new Set(this.landmarks().map((l) => l.zone).filter((z): z is string => !!z))].sort(),
  );
  /** The places of the answer shown on the map; empty: the map shows the landmarks. */
  readonly route = signal<RouteStop[]>([]);
  readonly currentStop = signal(0);
  /** Kept in this page only: neither the API nor the assistant receives it. */
  readonly userPosition = signal<Position | null>(null);
  readonly locationRefused = signal(false);
  readonly directionsUrl = directionsUrl;
  /** The streets of each day, once the router has answered. */
  readonly streets = signal<ReadonlyMap<number, StreetLine>>(new Map());
  readonly durationLabel = durationLabel;
  readonly distanceLabel = distanceLabel;
  private sightsLayer: Leaflet.LayerGroup | null = null;
  private peopleLayer: Leaflet.LayerGroup | null = null;
  private readonly peopleMarkers = new Map<string, Leaflet.Marker>();
  private routeLayer: Leaflet.LayerGroup | null = null;
  private routeMarkers: Leaflet.Marker[] = [];
  private userMarker: Leaflet.Marker | null = null;
  private watchId: number | null = null;
  private L: typeof Leaflet | null = null;
  private map: Leaflet.Map | null = null;
  private markers: { pin: LandmarkPin; marker: Leaflet.Marker }[] = [];
  private mapResizeObserver: ResizeObserver | null = null;
  private destroyed = false;

  readonly displayName = computed(() => {
    const u = this.session.user();
    return u ? fullName(u.firstName, u.lastName) : '';
  });
  readonly avatar = computed(() => avatarUrl(this.displayName()));
  readonly greetingName = computed(() => this.session.user()?.firstName || this.translate.instant('CLIENT.TRAVELER'));

  constructor() {
    effect(() => {
      if (this.assistantOn()) untracked(() => this.loadConversations());
    });
    effect(() => {
      if (this.uiBridge.historyToggle() > 0) untracked(() => this.toggleSidebar());
    });
    effect(() => {
      // Untracked: it reads the drawn route, and the next answer with places would empty the new chat again.
      if (this.uiBridge.newChat() > 0) untracked(() => this.createNewChat());
    });
  }

  ngOnInit(): void {
    this.loadDashboard();
    this.catalog.landmarkPins().subscribe({
      next: (pins) => {
        this.landmarks.set(pins);
        this.addMarkers(pins);
      },
      error: () => undefined,
    });
    this.catalog.artisans({ limit: 100 }).subscribe({ next: (p) => this.addPeople(p.items, 'ARTISAN'), error: () => undefined });
    this.catalog.guides({ limit: 100 }).subscribe({ next: (p) => this.addPeople(p.items, 'GUIDE'), error: () => undefined });
  }

  ngAfterViewInit(): void {
    void this.initMap();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.mapResizeObserver?.disconnect();
    if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId);
    this.map?.remove();
    this.map = null;
  }

  // ---- dashboard ----

  loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    forkJoin({
      all: this.bookings.list({ limit: 1 }),
      awaiting: this.bookings.list({ status: 'AWAITING_CONFIRMATION', limit: 1 }),
      unpaid: this.bookings.list({ status: 'PENDING_PAYMENT', limit: 1 }),
      completed: this.bookings.list({ status: 'COMPLETED', limit: 1 }),
      itineraries: this.client.itineraries({ limit: 3 }),
    }).subscribe({
      next: (r) => {
        this.counts.set({
          total: r.all.meta.total,
          pending: r.awaiting.meta.total + r.unpaid.meta.total,
          completed: r.completed.meta.total,
        });
        this.itineraries.set(r.itineraries.items);
        this.isLoading.set(false);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        this.errorMessage.set(this.texts.of(err));
      },
    });
  }

  // ---- assistant ----

  loadConversations(): void {
    this.history.set('loading');
    this.assistant.conversations({ limit: 50 }).subscribe({
      next: (page) => {
        this.conversations.set(page.items);
        this.history.set('ready');
        if (page.items.length > 0 && this.activeConversationId() === null) this.selectConversation(page.items[0].id);
      },
      error: (err: unknown) => {
        this.history.set('failed');
        this.refused(err);
      },
    });
  }

  selectConversation(id: string): void {
    this.closeRoute();
    this.activeConversationId.set(id);
    this.chatMessages.set([]);
    this.chatError.set('');
    this.assistant.messages(id, { limit: 100 }).subscribe({
      next: (messages) => {
        if (this.activeConversationId() !== id) return;
        this.chatMessages.set(messages);
        this.showPlaces([...messages].reverse().find((m) => m.places?.length));
        this.shouldScroll = true;
      },
      error: (err: unknown) => {
        if (!this.refused(err)) this.chatError.set(this.texts.of(err));
      },
    });
  }

  /** The assistant was turned off meanwhile: everything of it leaves the page. */
  private refused(err: unknown): boolean {
    const off = ApiError.from(err).code === 'ASSISTANT_DISABLED';
    if (off) {
      this.turnedOff.set(true);
      this.sidebarOpen = false;
      this.closeRoute();
    }
    return off;
  }

  /** A fresh, empty chat: the conversation is created by the first message. */
  createNewChat(): void {
    this.closeRoute();
    this.activeConversationId.set(null);
    this.chatMessages.set([]);
    this.chatError.set('');
  }

  resetChat(): void {
    this.createNewChat();
  }

  sendMessage(): void {
    const text = this.chatInput().trim();
    if (!text || this.isSending()) return;
    const conversationId = this.activeConversationId();
    const pending: AssistantMessage = {
      id: `pending-${Date.now()}`,
      role: 'USER',
      body: text,
      sources: [],
      intent: null,
      itinerary: null,
      savedItineraryId: null,
      createdAt: new Date().toISOString(),
    };
    this.chatMessages.update((list) => [...list, pending]);
    this.chatInput.set('');
    this.chatError.set('');
    this.isSending.set(true);
    this.shouldScroll = true;
    this.assistant.chat(text, conversationId).subscribe({
      next: (answer) => {
        this.isSending.set(false);
        this.activeConversationId.set(answer.conversation.id);
        this.chatMessages.update((list) => [...list.filter((m) => m.id !== pending.id), answer.message, answer.reply]);
        if (answer.reply.places?.length) this.showPlaces(answer.reply);
        this.conversations.update((list) => [answer.conversation, ...list.filter((c) => c.id !== answer.conversation.id)]);
        this.shouldScroll = true;
      },
      error: (err: unknown) => {
        this.isSending.set(false);
        this.chatMessages.update((list) => list.filter((m) => m.id !== pending.id));
        this.chatInput.set(text);
        if (this.refused(err)) return;
        const e = ApiError.from(err);
        if (e.code === 'NOT_FOUND' && conversationId) {
          // Deleted on another device: the same question starts a new conversation.
          this.createNewChat();
          this.sendMessage();
          return;
        }
        const wait = { wait: this.texts.wait(e) };
        this.chatError.set(
          this.texts.of(e, {
            ASSISTANT_UNAVAILABLE: 'CLIENT.ASSISTANT_UNAVAILABLE',
            RATE_LIMITED: this.translate.instant((e.retryAfterSeconds ?? 0) > 600 ? 'CLIENT.ASSISTANT_DAY_USED' : 'CLIENT.ASSISTANT_BUSY', wait) as string,
          }),
        );
        this.shouldScroll = true;
      },
    });
  }

  sendSuggestion(key: string): void {
    this.chatInput.set(this.translate.instant(key));
    this.sendMessage();
  }

  onChatKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  updateChatInput(event: Event): void {
    this.chatInput.set((event.target as HTMLInputElement).value);
  }

  /** A trip the assistant drafted is saved first: the link shows a saved trip. */
  shareMessage(message: AssistantMessage): void {
    if (message.savedItineraryId) this.openSharing(message.savedItineraryId);
    else this.saveItinerary(message, true);
  }

  openSharing(id: string): void {
    this.sharing.set({ id, token: this.itineraries().find((it) => it.id === id)?.shareToken ?? null });
  }

  shareChanged(id: string, shareToken: string | null): void {
    this.itineraries.update((list) => list.map((it) => (it.id === id ? { ...it, shareToken } : it)));
  }

  saveItinerary(message: AssistantMessage, thenShare = false): void {
    if (this.savingItinerary()) return;
    this.savingItinerary.set(message.id);
    this.assistant.saveItinerary(message.id).subscribe({
      next: (itinerary) => {
        this.savingItinerary.set(null);
        this.chatMessages.update((list) => list.map((m) => (m.id === message.id ? { ...m, savedItineraryId: itinerary.id } : m)));
        if (thenShare) this.openSharing(itinerary.id);
        this.client.itineraries({ limit: 3 }).subscribe({ next: (p) => this.itineraries.set(p.items) });
      },
      error: (err: unknown) => {
        this.savingItinerary.set(null);
        if (this.refused(err)) return;
        this.chatError.set(this.texts.of(err, { VALIDATION_ERROR: 'CLIENT.ITINERARY_SAVE_ERROR', ITINERARY_LIMIT_REACHED: 'ITINERARY.LIMIT_REACHED' }));
        this.shouldScroll = true;
      },
    });
  }

  toggleConvMenu(id: string, event: Event): void {
    event.stopPropagation();
    this.openMenuConvId.update((v) => (v === id ? null : id));
  }

  startRename(c: AssistantConversation): void {
    this.renamingConvId.set(c.id);
    this.renameValue.set(c.title || '');
    this.openMenuConvId.set(null);
  }

  saveRename(id: string): void {
    const title = this.renameValue().trim().slice(0, 120);
    if (!title) {
      this.renamingConvId.set(null);
      return;
    }
    this.assistant.rename(id, title).subscribe({
      next: (updated) => {
        this.conversations.update((list) => list.map((c) => (c.id === id ? updated : c)));
        this.renamingConvId.set(null);
      },
      error: () => this.renamingConvId.set(null),
    });
  }

  cancelRename(): void {
    this.renamingConvId.set(null);
  }

  requestDelete(id: string): void {
    this.confirmDeleteConvId.set(id);
    this.openMenuConvId.set(null);
  }

  confirmDelete(): void {
    const id = this.confirmDeleteConvId();
    if (id === null) return;
    this.assistant.remove(id).subscribe({
      next: () => {
        this.conversations.update((list) => list.filter((c) => c.id !== id));
        if (this.activeConversationId() === id) {
          const next = this.conversations()[0];
          if (next) this.selectConversation(next.id);
          else this.createNewChat();
        }
        this.confirmDeleteConvId.set(null);
      },
      error: () => this.confirmDeleteConvId.set(null),
    });
  }

  cancelDelete(): void {
    this.confirmDeleteConvId.set(null);
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  onDocumentClick(): void {
    this.openMenuConvId.set(null);
  }

  getConversationTitle(c: AssistantConversation): string {
    return c.title || this.translate.instant('CLIENT.NEW_CONVERSATION');
  }

  /** The assistant answers in light Markdown: shown as plain lines, headings in bold. */
  getChatLines(text: string): ChatLine[] {
    if (!text) return [];
    return text
      .split('\n')
      .map((raw) => {
        const heading = /^\s*#{1,6}\s/.test(raw);
        const cleaned = raw
          .trim()
          .replace(/^#{1,6}\s*/, '')
          .replace(/^[-*•]\s+/, '• ')
          .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
          .replace(/[*_~`]+/g, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
        if (!cleaned) return null;
        return { text: cleaned, isTitle: heading || (cleaned.endsWith(':') && cleaned.length < 60) };
      })
      .filter((l): l is ChatLine => l !== null);
  }

  private scrollToBottom(): void {
    const el = this.chatContainer?.nativeElement;
    if (el) el.scrollTop = el.scrollHeight;
  }

  // ---- map ----

  /** Leaflet is loaded here, in the browser only (it reads `window` when imported). */
  private async initMap(): Promise<void> {
    const el = this.mapContainer?.nativeElement;
    if (!el || this.map) return;
    if (el.clientWidth === 0 || el.clientHeight === 0) {
      setTimeout(() => void this.initMap(), 100);
      return;
    }
    // Leaflet 1.9 is CommonJS: the production build hands its functions over on `default`, the dev
    // server on the module itself. Reading only the module left the map unbuilt (`t.map is not a function`).
    const mod: typeof Leaflet & { default?: typeof Leaflet } = await import('leaflet');
    const L = (this.L ??= mod.default ?? mod);
    if (this.destroyed || this.map) return;
    this.map = L.map(el, { center: MARRAKECH, zoom: 11, zoomControl: false, attributionControl: true });
    L.control.zoom({ position: 'bottomleft' }).addTo(this.map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap, FOSSGIS',
      maxZoom: 18,
    }).addTo(this.map);
    this.mapResizeObserver = new ResizeObserver(() => this.map?.invalidateSize());
    this.mapResizeObserver.observe(el);
    this.map.invalidateSize();
    this.map.on('zoomend', () => this.drawSights());
    void this.loadSights();
    this.addMarkers(this.filteredLandmarks());
    this.drawPeople();
    this.drawRoute();
  }

  private async loadSights(): Promise<void> {
    try {
      const response = await fetch('/assets/map/sights.json');
      if (!response.ok) return;
      this.sights.set(((await response.json()) as { places: Sight[] }).places);
      this.drawSights();
    } catch {
      // The landmarks are there without them.
    }
  }

  /** Small points, below the landmarks, the people and the trip. Their source is named, nothing says that we checked them. */
  private drawSights(): void {
    const L = this.L;
    if (!this.map || !L) return;
    this.sightsLayer?.remove();
    this.sightsLayer = null;
    if (!this.showsLandmarks() || this.map.getZoom() < SIGHTS_FROM_ZOOM) return;
    const layer = L.layerGroup().addTo(this.map);
    this.sightsLayer = layer;
    for (const [name, kind, city, latitude, longitude] of this.filteredSights()) {
      const popup = [
        `<strong>${escapeHtml(name)}</strong>`,
        escapeHtml(`${this.categoryLabel(kind)} · ${city}`),
        this.goThereLink({ latitude, longitude }),
        '<small>© OpenStreetMap</small>',
      ].join('<br/>');
      L.circleMarker([latitude, longitude], { radius: 7, color: '#fff', weight: 2, fillColor: '#c8702a', fillOpacity: 0.95 })
        .addTo(layer)
        .bringToBack()
        .bindPopup(popup, { maxWidth: 260 });
    }
  }

  private addMarkers(pins: LandmarkPin[]): void {
    const L = this.L;
    if (!this.map || !L) return;
    this.markers.forEach((m) => m.marker.remove());
    this.markers = [];
    if (!this.showsLandmarks()) return;
    // Beside a trip they all stay, smaller: its own stops already have their number.
    const besideTrip = this.route().length > 0;
    const inRoute = this.routeKeys();
    this.markers = pins.filter((pin) => !inRoute.has(`LANDMARK ${pin.id}`)).map((pin) => {
      const icon = L.divIcon({
        className: 'landmark-marker',
        html: `<div class="landmark-marker__pin${besideTrip ? ' landmark-marker__pin--small' : ''}">📍</div>`,
        iconSize: besideTrip ? [24, 30] : [32, 40],
        iconAnchor: besideTrip ? [12, 30] : [16, 40],
        popupAnchor: [0, besideTrip ? -31 : -42],
      });
      const popup = [
        `<strong>${escapeHtml(pin.name)}</strong>`,
        escapeHtml([this.categoryLabel(pin.category), pin.zone].filter(Boolean).join(' · ')),
        escapeHtml(this.priceLabel(pin.priceCategory)),
      ].join('<br/>');
      const marker = L.marker([pin.latitude, pin.longitude], { icon }).addTo(this.map!).bindPopup(`${popup}<br/>${this.goThereLink(pin)}`, { maxWidth: 260 });
      return { pin, marker };
    });
  }

  private addPeople(list: (PublicArtisan | PublicGuide)[], kind: PersonPin['kind']): void {
    const pins = list.flatMap((p): PersonPin[] =>
      p.visitPoint
        ? [{ id: p.id, kind, name: fullName(p.firstName, p.lastName), craft: 'craftCategory' in p ? p.craftCategory : null, city: p.city, ...p.visitPoint }]
        : [],
    );
    this.people.update((all) => [...all, ...pins]);
    this.drawPeople();
  }

  private routeKeys(): Set<string> {
    return new Set(this.route().map((s) => `${s.kind} ${s.refId}`));
  }

  private goThereLink(to: Position): string {
    return `<a href="${directionsUrl(to)}" target="_blank" rel="noopener">${escapeHtml(this.translate.instant('CLIENT.GO_THERE'))}</a>`;
  }

  private shownPeople(): PersonPin[] {
    const kind = this.selectedKind();
    const inRoute = this.routeKeys();
    return this.people().filter((p) => (!kind || p.kind === kind) && !inRoute.has(`${p.kind} ${p.id}`));
  }

  /** They stay on the map beside a trip: the traveller sees who works along the way. */
  private drawPeople(): void {
    const L = this.L;
    if (!this.map || !L) return;
    this.peopleLayer?.remove();
    const layer = L.layerGroup().addTo(this.map);
    this.peopleLayer = layer;
    for (const p of this.shownPeople()) {
      const artisan = p.kind === 'ARTISAN';
      const icon = L.divIcon({
        className: 'person-marker',
        html: `<div class="person-marker__pin person-marker__pin--${artisan ? 'artisan' : 'guide'}">${artisan ? '🏺' : '🧭'}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -16],
      });
      const popup = [
        `<strong>${escapeHtml(p.name)}</strong>`,
        escapeHtml([this.craftOf(p), p.city].filter(Boolean).join(' · ')),
        p.directions ? escapeHtml(p.directions) : '',
        p.hours ? escapeHtml(this.translate.instant('CLIENT.OPENING_HOURS', { hours: p.hours })) : '',
        `<a href="/${artisan ? 'artisans' : 'guides'}/${encodeURIComponent(p.id)}">${escapeHtml(this.translate.instant('CLIENT.SEE_PROFILE'))}</a>`,
        this.goThereLink(p),
      ];
      const marker = L.marker([p.latitude, p.longitude], { icon, title: p.name }).addTo(layer);
      this.peopleMarkers.set(p.id, marker.bindPopup(popup.filter(Boolean).join('<br/>'), { maxWidth: 260 }));
    }
  }

  craftOf(p: PersonPin): string {
    return this.translate.instant(p.kind === 'ARTISAN' ? craftLabelKey(p.craft) : 'CLIENT.MAP_KIND_GUIDE_ONE') as string;
  }

  flyToPerson(p: PersonPin): void {
    this.map?.flyTo([p.latitude, p.longitude], 15, { duration: 1.2 });
    this.peopleMarkers.get(p.id)?.openPopup();
  }

  showKind(kind: MapKind | null): void {
    this.selectedKind.set(kind);
    this.refit();
  }

  private refit(): void {
    this.closeRoute();
    const landmarks = this.filteredLandmarks();
    this.addMarkers(landmarks);
    this.drawSights();
    this.drawPeople();
    const pins: Position[] = this.showsLandmarks() ? landmarks : this.shownPeople();
    if (pins.length > 0 && this.map && this.L) {
      const bounds = this.L.latLngBounds(pins.map((l) => [l.latitude, l.longitude] as [number, number]));
      this.map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    }
  }

  filterByCategorie(category: string | null): void {
    this.selectedCategorie.set(category);
    this.refit();
  }

  filterByZone(zone: string | null): void {
    this.selectedZone.set(zone);
    this.refit();
  }

  flyToLandmark(pin: LandmarkPin): void {
    if (!this.map) return;
    this.map.flyTo([pin.latitude, pin.longitude], 14, { duration: 1.2 });
    this.markers.find((m) => m.pin.id === pin.id)?.marker.openPopup();
  }

  /** Asked by the traveller's own click; the browser then asks for their consent. */
  centerOnUserLocation(): void {
    if (!this.map) return;
    const known = this.userPosition();
    if (known) this.map.flyTo([known.latitude, known.longitude], 15, { duration: 1.2 });
    if (this.watchId !== null) return;
    if (!navigator.geolocation) {
      this.locationRefused.set(true);
      return;
    }
    let first = true;
    this.watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        this.locationRefused.set(false);
        this.userPosition.set({ latitude: coords.latitude, longitude: coords.longitude });
        this.drawUser();
        if (first) this.map?.flyTo([coords.latitude, coords.longitude], 15, { duration: 1.2 });
        first = false;
      },
      (error) => {
        // A lost signal comes back by itself; a refusal does not.
        if (error.code !== error.PERMISSION_DENIED) return;
        if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId);
        this.watchId = null;
        this.locationRefused.set(true);
      },
      { enableHighAccuracy: true, maximumAge: 10_000 },
    );
  }

  private drawUser(): void {
    const position = this.userPosition();
    if (!position || !this.map || !this.L) return;
    const at: [number, number] = [position.latitude, position.longitude];
    if (this.userMarker) {
      this.userMarker.setLatLng(at);
      return;
    }
    const icon = this.L.divIcon({ className: 'user-location-marker', html: '<div class="user-dot"></div>', iconSize: [16, 16], iconAnchor: [8, 8] });
    this.userMarker = this.L.marker(at, { icon }).addTo(this.map).bindPopup(escapeHtml(this.translate.instant('CLIENT.YOU_ARE_HERE')));
  }

  // ---- the assistant's places on the map ----

  showPlaces(message: AssistantMessage | undefined): void {
    const stops = routeStops(message?.places);
    if (stops.length === 0) return;
    this.route.set(stops);
    this.currentStop.set(0);
    this.streets.set(new Map());
    this.addMarkers(this.filteredLandmarks());
    this.drawPeople();
    this.drawRoute();
  }

  protected readonly tripDays = tripDays;

  /** The programme goes after the first paragraph of a trip: roads, bookings and budget come below it. */
  chatParts(message: AssistantMessage): { before: string; after: string } {
    const cut = message.itinerary?.days.length ? message.body.indexOf('\n\n') : -1;
    return cut < 0 ? { before: message.body, after: '' } : { before: message.body.slice(0, cut), after: message.body.slice(cut + 2) };
  }

  /** A stop of the written programme, shown on the map. */
  showStop(message: AssistantMessage, order: number): void {
    this.showPlaces(message);
    this.scrollToMap();
    this.goToStop(order - 1);
  }

  /** On a phone the map is below the chat. */
  scrollToMap(): void {
    this.mapContainer?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  closeRoute(): void {
    if (this.route().length === 0) return;
    this.route.set([]);
    this.drawPeople();
    this.routeLayer?.remove();
    this.routeLayer = null;
    this.addMarkers(this.filteredLandmarks());
  }

  private drawRoute(): void {
    const L = this.L;
    const stops = this.route();
    if (!this.map || !L || stops.length === 0) return;
    this.routeLayer?.remove();
    const layer = L.layerGroup().addTo(this.map);
    this.routeLayer = layer;
    // Dashed: the order of the stops only, until the streets are known.
    const lines = dayLines(stops).map((line) => ({
      ...line,
      drawn: L.polyline(line.points, { color: line.color, weight: 4, opacity: 0.75, dashArray: '8 8' }).addTo(layer),
    }));
    for (const link of betweenDays(stops)) L.polyline(link, { color: '#5b5348', weight: 3, opacity: 0.6, dashArray: '2 8' }).addTo(layer);
    void this.followStreets(lines, layer);
    this.routeMarkers = stops.map((stop, i) => {
      const icon = L.divIcon({
        className: 'route-marker',
        html: `<div class="route-marker__pin" style="background:${stop.color}">${stop.order}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -16],
      });
      const note = stop.verified ? '' : `<br/>${escapeHtml(this.translate.instant('CLIENT.PLACE_UNVERIFIED'))}`;
      const go = `<br/><a href="${directionsUrl(stop)}" target="_blank" rel="noopener">${escapeHtml(this.translate.instant('CLIENT.GO_THERE'))}</a>`;
      const marker = L.marker([stop.latitude, stop.longitude], { icon, title: stop.name, zIndexOffset: 1000 }).addTo(layer);
      return marker.bindPopup(`<strong>${escapeHtml(stop.name)}</strong>${note}${go}`, { maxWidth: 260 }).on('click', () => this.currentStop.set(i));
    });
    const bounds = L.latLngBounds(stops.map((s): [number, number] => [s.latitude, s.longitude]));
    this.map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16, animate: false });
  }

  /** Replaces each dashed line by the way along the streets. Without an answer, the dashed line stays. */
  private async followStreets(
    lines: { day: number; points: [number, number][]; drawn: Leaflet.Polyline }[],
    layer: Leaflet.LayerGroup,
  ): Promise<void> {
    for (const [i, line] of lines.entries()) {
      // The public router asks for one request a second at most.
      if (i > 0) await new Promise((resolve) => setTimeout(resolve, 1100));
      if (this.destroyed || this.routeLayer !== layer) return;
      const street = await fetchStreet(line.points);
      if (!street || this.destroyed || this.routeLayer !== layer) continue;
      line.drawn.setLatLngs(street.points).setStyle({ dashArray: '', opacity: 0.85, weight: 5 });
      this.streets.update((all) => new Map(all).set(line.day, street));
    }
  }

  goToStop(index: number): void {
    const stop = this.route()[index];
    if (!stop) return;
    this.currentStop.set(index);
    this.map?.flyTo([stop.latitude, stop.longitude], 16, { duration: 1 });
    this.routeMarkers[index]?.openPopup();
  }

  distanceTo(stop: RouteStop): string {
    const position = this.userPosition();
    return position ? distanceLabel(metresBetween(position, stop)) : '';
  }

  toggleMapExpand(): void {
    this.isMapExpanded.update((v) => !v);
  }

  categoryLabel(category: string): string {
    const key = `LANDMARK_CATEGORY.${category}`;
    const label = this.translate.instant(key) as string;
    return label === key ? category : label;
  }

  priceLabel(priceCategory: string): string {
    return this.translate.instant(`LANDMARK_PRICE.${priceCategory}`) as string;
  }
}
