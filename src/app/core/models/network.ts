import { Departure } from './departure';

/** The partners around a departure (`docs/client/partner-space.md`). Amounts in centimes. */
export type PartnerKind = 'HOST' | 'AMBASSADOR' | 'SHOWCASE' | 'ANIMATOR' | 'COOPERATIVE' | 'AGENCY';
export type ShareRole = 'GUIDE' | 'WORKSHOP' | 'ANIMATOR' | 'AGENCY' | 'PROPOSER' | 'PLATFORM';

export interface PriceShare {
  role: ShareRole;
  amount: number;
  per: 'GROUP' | 'PERSON';
  shown: boolean;
  /** `2027-03-14`: the agency paid it. */
  paidOn: string | null;
}

/** Written by the agency; it does not replace the agency's invoice. */
export interface DepartureReceipt {
  id: string;
  number: string;
  title: string;
  agencyName: string;
  licenceNumber: string;
  people: number;
  pricePerPerson: number;
  total: number;
  currency: string;
  /** Only what each agreed to show; the proposer's always, even 0. */
  lines: { role: ShareRole; name: string | null; amount: number; per: 'GROUP' | 'PERSON' }[];
  issuedAt: string;
  cancelledAt: string | null;
  cancelReason: string | null;
}

export interface PartnerMe {
  name: string;
  city: string;
  kind: PartnerKind;
  code: string;
  licenceNumber: string | null;
  /** A cooperative's page on the site. */
  cooperativeId: string | null;
  departures: number;
  people: number;
  present: number;
}

/** Asking to work with MarocSphere: erased once the team answered. */
export interface PartnerApplicationRequest {
  kind: PartnerKind;
  name: string;
  city: string;
  contact: string;
  licenceNumber: string | null;
  message: string | null;
}

export interface SpaceTraveller {
  seatId: string;
  /** Null: they did not agree to show it. */
  name: string | null;
  people: number;
  status: 'JOINED' | 'WAITING';
  /** Null while nobody said. */
  present: number | null;
  receipt: DepartureReceipt | null;
}

export interface SpaceDeparture {
  departure: Departure;
  accepted: boolean;
  people: number;
  travellers: SpaceTraveller[];
  shares: PriceShare[];
  cancelledReceipts: DepartureReceipt[];
  reviews: { rating: number; text: string | null }[];
}
