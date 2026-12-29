import { AssistantPlace } from '@core/models/engagement';
import { betweenDays, dayLines, directionsUrl, distanceLabel, durationLabel, metresBetween, readStreet, routeStops, streetUrl, tripDays } from './place-route';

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

  it('links the last stop of a day to the first of the next', () => {
    const stops = routeStops([place('A', 1, 31), place('B', 1, 32), place('C', 2, 33), place('D', null, 34)]);
    expect(betweenDays(stops)).toEqual([[[32, -8], [33, -8]]]);
  });

  it('writes the days with the numbers of the map, and leaves out a stop without a name', () => {
    const stop = (kind: string, refId: string | null, title: string | null) => ({ kind, refId, title, time: '10:00', note: null });
    const days = tripDays({
      places: [{ ...place('Bahia', 1), refId: 'a' }, { ...place('Chouara', 2), refId: 'b' }],
      itinerary: { title: 'x', startDate: null, notes: null, days: [
        { city: 'Marrakech', note: null, stops: [stop('LANDMARK', 'a', null), stop('NOTE', null, 'Thé'), stop('EXPERIENCE', 'z', null)] },
        { city: 'Fès', note: null, stops: [stop('LANDMARK', 'b', 'Chouara')] },
      ] },
    });
    expect(days.map((d) => d.stops.map((s) => [s.name, s.order]))).toEqual([[['Bahia', 1], ['Thé', null]], [['Chouara', 2]]]);
    expect(tripDays({ places: [], itinerary: null })).toEqual([]);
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
