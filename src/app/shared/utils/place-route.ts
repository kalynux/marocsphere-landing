import { AssistantMessage, AssistantPlace } from '@core/models/engagement';

export interface Position {
  latitude: number;
  longitude: number;
}
/** A place of the assistant's answer as the map shows it: `order` is the number on its pin. */
export interface RouteStop extends AssistantPlace {
  order: number;
  color: string;
}

/** One colour a day, readable on the map's light background. */
const DAY_COLORS = ['#B63739', '#1D6F5C', '#1F5FA8', '#8A4B08', '#6B3FA0', '#0F766E', '#9D174D'];

const dayColor = (day: number): string => DAY_COLORS[(day - 1) % DAY_COLORS.length];

/** The numbered stops, in the order the assistant gives them: day by day for a trip. */
export function routeStops(places: AssistantPlace[] | null | undefined): RouteStop[] {
  return (places ?? []).map((p, i) => ({ ...p, order: i + 1, color: dayColor(p.day ?? 1) }));
}

/** One line a day. Suggestions without a day are choices, not a way to follow: no line. */
export function dayLines(stops: RouteStop[]): { day: number; color: string; points: [number, number][] }[] {
  const days = new Map<number, RouteStop[]>();
  for (const s of stops) if (s.day !== null) days.set(s.day, [...(days.get(s.day) ?? []), s]);
  return [...days.values()]
    .filter((d) => d.length > 1)
    .map((d) => ({ day: d[0].day!, color: d[0].color, points: d.map((s): [number, number] => [s.latitude, s.longitude]) }));
}

/** From the last stop of a day to the first of the next: the order of the towns, not a road to follow. */
export function betweenDays(stops: RouteStop[]): [number, number][][] {
  const dated = stops.filter((s) => s.day !== null);
  return dated.slice(1).flatMap((s, i): [number, number][][] => {
    const before = dated[i];
    return before.day === s.day ? [] : [[[before.latitude, before.longitude], [s.latitude, s.longitude]]];
  });
}

export interface TripDay {
  number: number;
  city: string | null;
  note: string | null;
  color: string;
  /** `order`: the number of its pin; null for a stop the map cannot show. */
  stops: { name: string; time: string | null; note: string | null; order: number | null }[];
}

/** The programme written under the answer, with the numbers and colours of the map. A stop nobody named is left out. */
export function tripDays(message: Pick<AssistantMessage, 'itinerary' | 'places'>): TripDay[] {
  const pins = routeStops(message.places);
  return (message.itinerary?.days ?? []).map((day, i) => ({
    number: i + 1,
    city: day.city,
    note: day.note,
    color: dayColor(i + 1),
    stops: day.stops.flatMap((s) => {
      const pin = s.refId ? pins.find((p) => p.day === i + 1 && p.kind === s.kind && p.refId === s.refId) : undefined;
      const name = pin?.name ?? s.title;
      return name ? [{ name, time: s.time, note: s.note, order: pin?.order ?? null }] : [];
    }),
  }));
}

/** Metres as the crow flies. */
export function metresBetween(a: Position, b: Position): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(h));
}

export function distanceLabel(metres: number): string {
  return metres < 1000 ? `${Math.round(metres / 10) * 10} m` : `${(metres / 1000).toFixed(metres < 10_000 ? 1 : 0)} km`;
}

/** Opens the way in the phone's own map application. The traveller's position is not in the link. */
export function directionsUrl(stop: Position): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${stop.latitude},${stop.longitude}`;
}
