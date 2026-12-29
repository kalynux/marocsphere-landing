import { ItineraryStop } from '@core/models/itinerary';
import { MAX_DAYS, MAX_STOPS, TripDraft, addStop, dayDate, dayFor, draftPins, moved, refusedStops, removeStop, sameTrip, stopToDay, toBody } from './trip-draft';

const place = (refId: string, latitude: number | null = 31, longitude: number | null = -7): ItineraryStop => ({
  kind: 'LANDMARK', refId, title: `Place ${refId}`, time: null, note: null, available: true, latitude, longitude,
});
const day = (city: string, ...stops: ItineraryStop[]) => ({ city, note: '', stops });
const draft = (...days: TripDraft['days']): TripDraft => ({ title: ' Mon voyage ', startDate: '2027-03-31', notes: ' ', days });

describe('trip draft', () => {
  it('sends blank texts as null, and a title only for a note', () => {
    const note: ItineraryStop = { ...place('x', null, null), kind: 'NOTE', refId: null, title: ' Dîner ', time: '20:00' };
    expect(toBody(draft(day(' ', place('a'), note)))).toEqual({
      title: 'Mon voyage',
      startDate: '2027-03-31',
      notes: null,
      days: [
        {
          city: null,
          note: null,
          stops: [
            { kind: 'LANDMARK', refId: 'a', title: null, time: null, note: null },
            { kind: 'NOTE', refId: null, title: 'Dîner', time: '20:00', note: null },
          ],
        },
      ],
    });
  });

  it('knows an unsaved change from spaces typed at the end', () => {
    const saved = draft(day('Fès', place('a')));
    expect(sameTrip(saved, { ...saved, title: 'Mon voyage' })).toBe(true);
    expect(sameTrip(saved, removeStop(saved, 0, 0))).toBe(false);
  });

  it('moves an entry, never past an end', () => {
    expect(moved(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
    expect(moved(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
  });

  it('moves a stop to another day unless that day is full', () => {
    const next = stopToDay(draft(day('Fès', place('a'), place('b')), day('Rabat')), 0, 0, 1);
    expect(next.days.map((d) => d.stops.map((s) => s.refId))).toEqual([['b'], ['a']]);
    const full = draft(day('Fès', place('a')), day('Rabat', ...Array.from({ length: MAX_STOPS }, (_, i) => place(String(i)))));
    expect(stopToDay(full, 0, 0, 1)).toBe(full);
  });

  it('puts a place in a day of its city, else in the last day with room, else in a new day', () => {
    const full = Array.from({ length: MAX_STOPS }, (_, i) => place(String(i)));
    expect(dayFor(draft(day('Fès'), day('Rabat')), 'fès')).toBe(0);
    expect(dayFor(draft(day('Fès'), day('Rabat')), 'Agadir')).toBe(1);
    expect(dayFor(draft(), 'Fès')).toBe(0);
    expect(dayFor(draft(day('Fès', ...full)), 'Fès')).toBe(1);
    expect(dayFor(draft(...Array.from({ length: MAX_DAYS }, () => day('Fès', ...full))), 'Fès')).toBeNull();
    expect(addStop(draft(), 0, place('a'), 'Fès').days).toEqual([day('Fès', place('a'))]);
  });

  it('dates the days across a month, and only from a real date', () => {
    expect(dayDate('2027-03-31', 1)).toBe('2027-04-01');
    expect(dayDate('', 0)).toBeNull();
  });

  it('numbers on the map only the stops with a point', () => {
    const pins = draftPins(draft(day('Fès', place('a'), place('b', null, null)), day('Rabat', place('c'))));
    expect(pins.map((p) => [p.refId, p.order, p.day])).toEqual([['a', 1, 1], ['c', 2, 2]]);
  });

  it('reads which stops the API refused', () => {
    expect(refusedStops({ 'days[0].stops[12].refId': 'x', title: 'y', 'days[2].city': 'z' })).toEqual(['0.12']);
  });
});
