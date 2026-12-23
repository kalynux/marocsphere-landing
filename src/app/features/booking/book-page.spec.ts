import { addDays, localDate, tourStarts } from './book-page';

describe('booking dates', () => {
  it('gives the date on the clock of the time zone', () => {
    // Tokyo has no summer time: 20:00 UTC on 14 January is 05:00 on the 15th there. (Morocco's
    // offset changes with the tz database, so it is not what this test pins down.)
    expect(localDate('2027-01-14T20:00:00Z', 'Asia/Tokyo')).toBe('2027-01-15');
    expect(localDate('2027-01-14T20:00:00Z', 'UTC')).toBe('2027-01-14');
  });

  it('adds days across months', () => {
    expect(addDays('2027-01-30', 3)).toBe('2027-02-02');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
});

describe('tourStarts', () => {
  const ranges = [{ startAt: '2027-01-15T08:00:00Z', endAt: '2027-01-15T11:00:00Z' }];

  it('starts every half hour and ends inside the range', () => {
    const starts = tourStarts(ranges, 2, 0).map((s) => s.startAt);
    expect(starts).toEqual(['2027-01-15T08:00:00.000Z', '2027-01-15T08:30:00.000Z', '2027-01-15T09:00:00.000Z']);
  });

  it('skips what is too soon, rounding up to the half hour', () => {
    const earliest = Date.parse('2027-01-15T08:10:00Z');
    expect(tourStarts(ranges, 2, earliest).map((s) => s.startAt)).toEqual(['2027-01-15T08:30:00.000Z', '2027-01-15T09:00:00.000Z']);
  });

  it('has nothing when the tour is longer than the range', () => {
    expect(tourStarts(ranges, 4, 0)).toEqual([]);
  });
});
