import { AssistantPlace } from '@core/models/engagement';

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

/** The numbered stops, in the order the assistant gives them: day by day for a trip. */
export function routeStops(places: AssistantPlace[] | null | undefined): RouteStop[] {
  return (places ?? []).map((p, i) => ({ ...p, order: i + 1, color: DAY_COLORS[((p.day ?? 1) - 1) % DAY_COLORS.length] }));
}

/** One line a day. Suggestions without a day are choices, not a way to follow: no line. */
export function dayLines(stops: RouteStop[]): { day: number; color: string; points: [number, number][] }[] {
  const days = new Map<number, RouteStop[]>();
  for (const s of stops) if (s.day !== null) days.set(s.day, [...(days.get(s.day) ?? []), s]);
  return [...days.values()]
    .filter((d) => d.length > 1)
    .map((d) => ({ day: d[0].day!, color: d[0].color, points: d.map((s): [number, number] => [s.latitude, s.longitude]) }));
}

/** The way along the streets, as the map draws it. */
export interface StreetLine {
  points: [number, number][];
  metres: number;
  minutes: number;
  onFoot: boolean;
}

const WALKABLE_METRES = 4000;

/** The public OpenStreetMap router (FOSSGIS): it receives the places' points only, never the traveller's position. */
export function streetUrl(points: [number, number][]): { url: string; onFoot: boolean } {
  const onFoot = points.every(([latitude, longitude], i) => {
    const before = points[i - 1];
    return !before || metresBetween({ latitude: before[0], longitude: before[1] }, { latitude, longitude }) <= WALKABLE_METRES;
  });
  const way = onFoot ? 'routed-foot/route/v1/foot' : 'routed-car/route/v1/driving';
  const stops = points.map(([latitude, longitude]) => `${longitude},${latitude}`).join(';');
  return { url: `https://routing.openstreetmap.de/${way}/${stops}?overview=full&geometries=geojson`, onFoot };
}

/** `null` for an answer that is not a way: the map keeps its dashed line. */
export function readStreet(answer: unknown, onFoot: boolean): StreetLine | null {
  const route = (answer as { routes?: { distance?: unknown; duration?: unknown; geometry?: { coordinates?: unknown } }[] } | null)?.routes?.[0];
  const line = route?.geometry?.coordinates;
  if (!Array.isArray(line) || line.length < 2 || typeof route?.distance !== 'number' || typeof route.duration !== 'number') return null;
  if (!line.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))) return null;
  return {
    points: line.map((p: number[]): [number, number] => [p[1], p[0]]),
    metres: route.distance,
    minutes: Math.max(1, Math.round(route.duration / 60)),
    onFoot,
  };
}

/** `null` when the router is off, too slow or refuses: the map keeps its dashed line. */
export async function fetchStreet(points: [number, number][]): Promise<StreetLine | null> {
  const { url, onFoot } = streetUrl(points);
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000), credentials: 'omit', referrerPolicy: 'origin' });
    return response.ok ? readStreet(await response.json(), onFoot) : null;
  } catch {
    return null;
  }
}

export function durationLabel(minutes: number): string {
  const rest = minutes % 60;
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, '0')}` : ''}`;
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
