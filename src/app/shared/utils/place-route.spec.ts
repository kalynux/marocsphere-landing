import { AssistantPlace } from '@core/models/engagement';
import { dayLines, directionsUrl, distanceLabel, durationLabel, metresBetween, readStreet, routeStops, streetUrl } from './place-route';

const place = (name: string, day: number | null, latitude = 31.6, longitude = -8): AssistantPlace => ({
  kind: 'LANDMARK', refId: null, name, city: 'Marrakech', latitude, longitude, day, verified: true,
});

describe('place route', () => {
  it('numbers the stops and gives each day its colour', () => {
    const stops = routeStops([place('A', 1), place('B', 1), place('C', 2)]);
    expect(stops.map((s) => s.order)).toEqual([1, 2, 3]);
    expect(stops[0].color).toBe(stops[1].color);
    expect(stops[2].color).not.toBe(stops[0].color);
    expect(routeStops(undefined)).toEqual([]);
  });

  it('draws one line a day, none between suggestions', () => {
    expect(dayLines(routeStops([place('A', 1), place('B', 1), place('C', 2)]))).toHaveLength(1);
    expect(dayLines(routeStops([place('A', null), place('B', null)]))).toEqual([]);
  });

  it('walks between near places and drives between far ones', () => {
    expect(streetUrl([[34.0617, -4.9839], [34.0665, -4.9707]])).toEqual({
      url: 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/-4.9839,34.0617;-4.9707,34.0665?overview=full&geometries=geojson',
      onFoot: true,
    });
    expect(streetUrl([[34.0617, -4.9839], [34.0665, -4.9707], [31.63, -7.98]]).url).toContain('routed-car');
  });

  it('reads the streets, and refuses what is not a way', () => {
    const route = { distance: 3487.2, duration: 2789, geometry: { coordinates: [[-4.98, 34.06], [-4.97, 34.07]] } };
    expect(readStreet({ routes: [route] }, true)).toEqual({ points: [[34.06, -4.98], [34.07, -4.97]], metres: 3487.2, minutes: 46, onFoot: true });
    for (const bad of [null, {}, { routes: [] }, { routes: [{ ...route, geometry: { coordinates: [[1]] } }] }, { routes: [{ ...route, distance: 'x' }] }])
      expect(readStreet(bad, true)).toBeNull();
    expect([durationLabel(46), durationLabel(65), durationLabel(120)]).toEqual(['46 min', '1 h 05', '2 h']);
  });

  it('measures and writes distances', () => {
    const metres = metresBetween({ latitude: 31.6241, longitude: -7.9936 }, { latitude: 31.632, longitude: -7.9861 });
    expect(Math.round(metres / 100)).toBe(11);
    expect(distanceLabel(646)).toBe('650 m');
    expect(distanceLabel(1130)).toBe('1.1 km');
  });

  it('sends only the destination to the map application', () => {
    expect(directionsUrl({ latitude: 31.6, longitude: -8 })).toBe('https://www.google.com/maps/dir/?api=1&destination=31.6,-8');
  });
});
