import { AssistantPlace } from '@core/models/engagement';
import { dayLines, directionsUrl, distanceLabel, metresBetween, routeStops } from './place-route';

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
