import { Itinerary, ItineraryBody, ItineraryStop, StopKind } from '@core/models/itinerary';
import { RouteStop, routeStops } from '@shared/utils/place-route';

/** The API's limits. */
export const MAX_DAYS = 30;
export const MAX_STOPS = 20;

export interface DraftDay {
  city: string;
  note: string;
  stops: ItineraryStop[];
}

/** The trip in the editor. Every change makes a new one; nothing is sent before "save". */
export interface TripDraft {
  title: string;
  startDate: string;
  notes: string;
  days: DraftDay[];
}

export function stopOf(kind: StopKind, refId: string | null, title: string): ItineraryStop {
  return { kind, refId, title, time: null, note: null, available: true, latitude: null, longitude: null };
}

export function toDraft(trip: Itinerary): TripDraft {
  return {
    title: trip.title,
    startDate: trip.startDate ?? '',
    notes: trip.notes ?? '',
    days: trip.days.map((d) => ({ city: d.city ?? '', note: d.note ?? '', stops: d.stops })),
  };
}

const orNull = (text: string | null): string | null => text?.trim() || null;

export function toBody(draft: TripDraft): ItineraryBody {
  return {
    title: draft.title.trim(),
    startDate: draft.startDate || null,
    notes: orNull(draft.notes),
    days: draft.days.map((d) => ({
      city: orNull(d.city),
      note: orNull(d.note),
      stops: d.stops.map((s) => ({
        kind: s.kind,
        refId: s.refId,
        title: s.kind === 'NOTE' ? s.title.trim() : null,
        time: s.time || null,
        note: orNull(s.note),
      })),
    })),
  };
}

/** The draft holds something the API does not have. */
export function sameTrip(a: TripDraft, b: TripDraft): boolean {
  return JSON.stringify(toBody(a)) === JSON.stringify(toBody(b));
}

/** `list` with the entry at `index` one place up (-1) or down (+1); the same list at its ends. */
export function moved<T>(list: T[], index: number, step: -1 | 1): T[] {
  const to = index + step;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

export function changeDay(draft: TripDraft, day: number, change: Partial<DraftDay>): TripDraft {
  return { ...draft, days: draft.days.map((d, i) => (i === day ? { ...d, ...change } : d)) };
}

export function changeStop(draft: TripDraft, day: number, stop: number, change: Partial<ItineraryStop>): TripDraft {
  return changeDay(draft, day, { stops: draft.days[day].stops.map((s, i) => (i === stop ? { ...s, ...change } : s)) });
}

export function removeStop(draft: TripDraft, day: number, stop: number): TripDraft {
  return changeDay(draft, day, { stops: draft.days[day].stops.filter((_, i) => i !== stop) });
}

/** At the end of another day; unchanged when that day is full. */
export function stopToDay(draft: TripDraft, day: number, stop: number, to: number): TripDraft {
  if (to === day || draft.days[to].stops.length >= MAX_STOPS) return draft;
  const taken = draft.days[day].stops[stop];
  return changeDay(removeStop(draft, day, stop), to, { stops: [...draft.days[to].stops, taken] });
}

/** Where a place chosen on another page goes: a day of its city, else the last one, else a new one. `null` when all is full. */
export function dayFor(draft: TripDraft, city: string | null): number | null {
  const free = draft.days.map((d, i) => ({ d, i })).filter(({ d }) => d.stops.length < MAX_STOPS);
  const sameCity = free.filter(({ d }) => !!city && d.city.trim().toLowerCase() === city.toLowerCase());
  const chosen = sameCity.at(-1) ?? free.at(-1);
  if (chosen) return chosen.i;
  return draft.days.length < MAX_DAYS ? draft.days.length : null;
}

export function addStop(draft: TripDraft, day: number, stop: ItineraryStop, city: string | null = null): TripDraft {
  const days = day < draft.days.length ? draft.days : [...draft.days, { city: city ?? '', note: '', stops: [] }];
  return changeDay({ ...draft, days }, day, { stops: [...days[day].stops, stop] });
}

/** The date of a day, from the first one. */
export function dayDate(startDate: string, index: number): string | null {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  return Number.isNaN(start) ? null : new Date(start + index * 86_400_000).toISOString().slice(0, 10);
}

/** The stops the map can show, numbered day by day. */
export function draftPins(draft: TripDraft): RouteStop[] {
  return routeStops(
    draft.days.flatMap((d, i) =>
      d.stops.flatMap((s) =>
        s.latitude === null || s.longitude === null
          ? []
          : [{ kind: s.kind, refId: s.refId, name: s.title, city: d.city || null, latitude: s.latitude, longitude: s.longitude, day: i + 1, verified: true }],
      ),
    ),
  );
}

/** `days[0].stops[1].refId` → "0.1": the stops the API refused. */
export function refusedStops(fields: Record<string, string>): string[] {
  return Object.keys(fields).flatMap((path) => {
    const hit = /^days\[(\d+)]\.stops\[(\d+)]/.exec(path);
    return hit ? [`${hit[1]}.${hit[2]}`] : [];
  });
}
