import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterRenderEffect, booleanAttribute, inject, input, output, viewChild } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import type * as Leaflet from 'leaflet';
import { RouteStop, dayLines, fetchStreet } from '@shared/utils/place-route';

/** Places on a map, in the browser only: numbered day by day with a line for each day, or plain dots. */
@Component({
  selector: 'app-places-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `<div #map class="z-0 h-full w-full"></div>`,
})
export class PlacesMap implements OnDestroy {
  readonly stops = input.required<RouteStop[]>();
  /** Dots without numbers: the places are choices, not a way to follow. */
  readonly dots = input(false, { transform: booleanAttribute });
  /** Asks the public router for the ways along the streets. Without it, a day is a dashed line. */
  readonly streets = input(false, { transform: booleanAttribute });
  /** The text of the button in a place's bubble; without it the bubble holds its name only. */
  readonly action = input('');
  readonly opened = output<RouteStop>();

  private readonly translate = inject(TranslateService);
  private readonly element = viewChild.required<ElementRef<HTMLElement>>('map');
  private map: Leaflet.Map | null = null;
  private drawing = 0;

  constructor() {
    // Never on the server.
    afterRenderEffect(() => {
      this.stops();
      this.action();
      void this.draw(this.element().nativeElement);
    });
  }

  ngOnDestroy(): void {
    this.drawing++;
    this.map?.remove();
  }

  private async draw(element: HTMLElement): Promise<void> {
    const turn = ++this.drawing;
    const stops = this.stops();
    // See client-home: the production build hands Leaflet over on `default`.
    const mod: typeof Leaflet & { default?: typeof Leaflet } = await import('leaflet');
    const L = mod.default ?? mod;
    if (turn !== this.drawing) return;
    this.map?.remove();
    const map = (this.map = L.map(element, { scrollWheelZoom: false }));
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap, FOSSGIS', maxZoom: 18 }).addTo(map);
    if (!stops.length) {
      map.setView([31.8, -7], 5);
      return;
    }
    map.fitBounds(L.latLngBounds(stops.map((s): [number, number] => [s.latitude, s.longitude])), { padding: [40, 40], maxZoom: 15, animate: false });
    for (const stop of stops) {
      const size = this.dots() ? 16 : 30;
      const html = this.dots() ? '<div class="place-dot"></div>' : `<div class="route-marker__pin" style="background:${stop.color}">${stop.order}</div>`;
      const icon = L.divIcon({ className: 'route-marker', html, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
      L.marker([stop.latitude, stop.longitude], { icon, title: stop.name, alt: stop.name }).addTo(map).bindPopup(() => this.bubble(stop));
    }
    const lines = dayLines(stops).map((line) => ({
      ...line,
      drawn: L.polyline(line.points, { color: line.color, weight: 4, opacity: 0.75, dashArray: '8 8' }).addTo(map),
    }));
    if (!this.streets()) return;
    for (const [i, line] of lines.entries()) {
      // The public router asks for one request a second at most.
      if (i > 0) await new Promise((resolve) => setTimeout(resolve, 1100));
      if (turn !== this.drawing) return;
      const street = await fetchStreet(line.points);
      if (turn !== this.drawing) return;
      if (street) line.drawn.setLatLngs(street.points).setStyle({ dashArray: '', opacity: 0.85, weight: 5 });
    }
  }

  /** Built from elements, never from a string: names come from the database. */
  private bubble(stop: RouteStop): HTMLElement {
    const box = document.createElement('div');
    box.dir = 'auto';
    const name = box.appendChild(document.createElement('strong'));
    name.textContent = stop.name;
    if (this.action()) {
      const button = box.appendChild(document.createElement('button'));
      button.type = 'button';
      button.className = 'place-bubble__open';
      button.textContent = this.translate.instant(this.action()) as string;
      button.addEventListener('click', () => this.opened.emit(stop));
    }
    return box;
  }
}
