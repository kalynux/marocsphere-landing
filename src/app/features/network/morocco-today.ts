/** The day in Morocco, `2027-03-14`, wherever the reader is. */
export function moroccoToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date());
}
