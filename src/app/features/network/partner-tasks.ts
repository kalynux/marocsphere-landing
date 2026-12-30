import { PartnerMe, SpaceDeparture } from '@core/models/network';

export type TaskKind = 'ACCEPT' | 'PRESENCE' | 'RECEIPT' | 'PAY' | 'TELL_CANCELLED' | 'SHARE_SHORT' | 'SHARE_GUARANTEED' | 'WELCOME';

/** One thing to do, on one departure. `count`: people, receipts or shares. */
export interface PartnerTask {
  kind: TaskKind;
  id: string;
  title: string;
  date: string;
  count: number;
}

/** What to do first comes first. */
const ORDER: TaskKind[] = ['PRESENCE', 'RECEIPT', 'ACCEPT', 'TELL_CANCELLED', 'PAY', 'SHARE_SHORT', 'WELCOME', 'SHARE_GUARANTEED'];
/** A longer list is no longer read: the departures are below. */
const SHOWN = 6;

/** Who proposes a departure to their own clients, as opposed to who sells or receives it. */
export function proposes(me: PartnerMe): boolean {
  return me.kind === 'HOST' || me.kind === 'AMBASSADOR' || me.kind === 'SHOWCASE';
}

/** What waits for this partner. `today`: the day in Morocco, `2027-03-14`. */
export function partnerTasks(me: PartnerMe, departures: SpaceDeparture[], today: string): PartnerTask[] {
  const tasks: PartnerTask[] = [];
  for (const s of departures) {
    const d = s.departure;
    const add = (kind: TaskKind, count: number) => count > 0 && tasks.push({ kind, id: d.id, title: d.title, date: kind === 'SHARE_SHORT' ? d.decideBy : d.startDate, count });
    if (proposes(me)) {
      if (d.status === 'CANCELLED') add('TELL_CANCELLED', d.startDate >= today ? s.people : 0);
      else if (d.joinable && !d.paused) {
        if (d.status === 'CONFIRMED') add('SHARE_GUARANTEED', d.maxPeople - d.peopleCount);
        else add('SHARE_SHORT', d.minPeople - d.peopleCount);
      }
      continue;
    }
    if (d.status === 'CANCELLED') continue;
    const agency = me.kind === 'AGENCY';
    if (agency && !s.accepted) {
      add('ACCEPT', d.past ? 0 : 1);
      continue;
    }
    if (d.status !== 'CONFIRMED') continue;
    if (today < d.startDate) {
      if (!agency) add('WELCOME', s.people);
      continue;
    }
    const joined = s.travellers.filter((t) => t.status === 'JOINED');
    add('PRESENCE', joined.filter((t) => t.present === null && !t.receipt).length);
    if (!agency) continue;
    add('RECEIPT', joined.filter((t) => (t.present ?? 0) > 0 && !t.receipt).length);
    add('PAY', s.shares.filter((x) => x.role !== 'AGENCY' && x.amount > 0 && !x.paidOn).length);
  }
  return tasks.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.date.localeCompare(b.date)).slice(0, SHOWN);
}
