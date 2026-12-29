import { formatDate, formatMad, timeAgo } from './display.utils';

const plain = (text: string) => text.replace(/\s/g, ' ');

describe('formatMad', () => {
  it('writes centimes as the language of the page does', () => {
    expect(plain(formatMad(125050, 'fr-FR'))).toBe('1 250,50 MAD');
    expect(formatMad(125050, 'en-GB')).toBe('1,250.50 MAD');
    expect(formatMad(45000, 'en-GB')).toBe('450 MAD');
    expect(formatMad(null)).toBe('');
  });
});

describe('formatDate', () => {
  // A summer day before 20 September 2026, when Morocco was one hour ahead of UTC; it is on UTC since.
  it('gives the day in Morocco, not the day of the visitor', () => {
    expect(formatDate('2026-07-14T23:30:00Z', 'en-GB')).toBe('15 Jul 2026');
  });
});

describe('timeAgo', () => {
  const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000 - 1000).toISOString();

  it('follows the language', () => {
    expect(timeAgo(ago(5), 'en-GB')).toBe('5 minutes ago');
    expect(plain(timeAgo(ago(5), 'fr-FR'))).toBe('il y a 5 minutes');
    expect(timeAgo(ago(60 * 25), 'en-GB')).toBe('yesterday');
  });

  it('gives the day after a week, and nothing without a date', () => {
    expect(timeAgo(ago(60 * 24 * 30), 'en-GB')).toMatch(/^\d+ \w+ \d{4}$/);
    expect(timeAgo(null)).toBe('');
  });
});
