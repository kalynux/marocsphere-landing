import { StopKind } from './itinerary';

/** The travel groups (`docs/client/travel-groups.md`). */
export type TravelStanding = 'REQUESTED' | 'INVITED' | 'MEMBER' | 'DECLINED' | 'LEFT' | 'REMOVED';

export interface TravelGroup {
  id: string;
  title: string;
  description: string | null;
  city: string;
  /** `2027-03-14`. */
  startDate: string;
  endDate: string;
  places: number;
  memberCount: number;
  languages: string[];
  interestGroupId: string | null;
  status: 'OPEN' | 'CLOSED';
  past: boolean;
  /** "Amina B."; null for a visitor. */
  organiser: string | null;
  mine: TravelStanding | null;
  organisedByMe: boolean;
  unread: number;
  /** The city or the dates changed, and the reader has not said that they still come. */
  changeToAccept: boolean;
  hiddenReason: string | null;
  createdAt: string;
}

export interface TravelGroupBody {
  title: string;
  description: string | null;
  city: string;
  startDate: string;
  endDate: string;
  places: number;
  languages: string[];
  interestGroupId: string | null;
  adult: true;
}

export interface TravelMember {
  id: string;
  name: string | null;
  organiser: boolean;
  me: boolean;
  status: TravelStanding;
  note: string | null;
  changeToAccept: boolean;
  since: string;
}

export interface TravelMessage {
  id: string;
  memberId: string;
  name: string | null;
  mine: boolean;
  /** `null` when MarocSphere hid it. */
  body: string | null;
  hidden: boolean;
  createdAt: string;
}

export interface TravelProposal {
  id: string;
  /** From 1; `null` for the whole trip. */
  day: number | null;
  kind: StopKind;
  refId: string | null;
  title: string;
  note: string | null;
  available: boolean;
  proposedBy: string | null;
  mine: boolean;
  votes: number;
  voted: boolean;
  kept: boolean;
}
