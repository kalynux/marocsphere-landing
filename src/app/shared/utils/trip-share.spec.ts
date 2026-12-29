import { SharedTrip } from '@core/models/itinerary';
import { facebookUrl, storyBlocks, whatsappUrl, wrapText } from './trip-share';

const link = 'https://www.marocsphere.com/trips/a_b-c';
const width = (line: string): number => line.length;

describe('trip share', () => {
  it('keeps the whole link in the addresses of WhatsApp and Facebook', () => {
    expect(new URL(whatsappUrl('Fès & Safi', link)).searchParams.get('text')).toBe(`Fès & Safi\n${link}`);
    expect(new URL(facebookUrl(link)).searchParams.get('u')).toBe(link);
  });

  it('names each day by its city and its places, and leaves an empty day out', () => {
    const stop = (title: string): SharedTrip['days'][0]['stops'][0] => ({ kind: 'LANDMARK', refId: '1', title, latitude: null, longitude: null });
    const trip: SharedTrip = {
      title: 'Voyage',
      days: [
        { number: 1, city: 'Fès', stops: [stop('Bab Boujloud'), stop('Jnan Sbil')] },
        { number: 2, city: null, stops: [] },
        { number: 3, city: null, stops: [stop('Safi')] },
      ],
    };
    expect(storyBlocks(trip, (d) => `Jour ${d}`)).toEqual([
      { heading: 'Jour 1 · Fès', places: 'Bab Boujloud · Jnan Sbil' },
      { heading: 'Jour 3', places: 'Safi' },
    ]);
  });

  it('cuts a long text at the last line allowed', () => {
    expect(wrapText('un deux trois', 7, 3, width)).toEqual(['un deux', 'trois']);
    expect(wrapText('un deux trois quatre', 7, 2, width)).toEqual(['un deux', 'trois…']);
    expect(wrapText('  ', 7, 2, width)).toEqual([]);
  });
});
