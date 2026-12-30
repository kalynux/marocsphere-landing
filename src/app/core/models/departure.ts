/** The departures of a guide or a cooperative (`docs/client/departures.md`). */
export interface Departure {
  id: string;
  host: { type: 'GUIDE' | 'COOPERATIVE'; id: string; name: string | null; city: string | null; onSite: boolean };
  /** A cooperative's: who receives the travellers. */
  artisan: { id: string; name: string } | null;
  status: 'PROPOSED' | 'OPEN' | 'CONFIRMED' | 'CANCELLED';
  title: string;
  description: string;
  city: string;
  meetingPoint: string;
  /** `2027-03-14`, and `09:00` in Morocco. */
  startDate: string;
  startTime: string;
  endDate: string;
  /** The last day to reach the minimum. */
  decideBy: string;
  minPeople: number;
  maxPeople: number;
  peopleCount: number;
  /** In centimes, paid to the host on the spot. */
  pricePerPerson: number;
  currency: string;
  included: string[];
  programme: { day: number; title: string; details: string | null }[];
  languages: string[];
  joinable: boolean;
  /** It is still time, with places or not. */
  waitable: boolean;
  past: boolean;
  mine: { status: 'JOINED' | 'WAITING' | 'LEFT' | 'REMOVED'; people: number; note: string | null; askedToConfirm: boolean;
    /** Whose code they came with. */
    proposedBy: string | null; reviewable: boolean; review: { rating: number; text: string | null } | null; hasReceipt: boolean } | null;
  /** The licensed agency that sells it; null: paid to the host, as before. */
  seller: { name: string; licenceNumber: string; licenceVerifiedOn: string } | null;
  /** The team is checking something: nobody finds or joins it. */
  paused: boolean;
  cancelCause: 'MINIMUM_NOT_REACHED' | 'NOT_APPROVED' | 'HOST' | 'STAFF' | 'HOST_LEFT' | null;
  cancelReason: string | null;
  createdAt: string;
}
