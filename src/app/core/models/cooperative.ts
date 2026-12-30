import { Craft, PhotoSizes } from './catalog';
import { LocalText } from './community';

/** What MarocSphere read itself is `VERIFIED`; the rest is only what the cooperative says. */
export type LicenceState = 'DECLARED' | 'VERIFIED' | 'EXPIRED';

export interface CooperativeLicence {
  kind: 'REGISTRATION' | 'LICENCE' | 'LABEL';
  name: string;
  number: string | null;
  issuer: string | null;
  /** A day, without a time. */
  expiresOn: string | null;
  state: LicenceState;
  verifiedOn: string | null;
}

export interface CooperativeCard {
  id: string;
  name: string;
  city: string;
  story: LocalText;
  crafts: Craft[];
  cover: PhotoSizes | null;
  location: { latitude: number; longitude: number } | null;
  artisanCount: number;
  verified: boolean;
}

export interface CooperativeSheet extends CooperativeCard {
  foundedYear: number | null;
  memberCount: number | null;
  contact: { phone: string | null; email: string | null; website: string | null } | null;
  licences: CooperativeLicence[];
}
