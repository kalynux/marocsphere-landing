export type Role =
  | 'CLIENT'
  | 'ARTISAN'
  | 'GUIDE'
  | 'DMC'
  | 'SUPPORT'
  | 'ADMIN'
  | 'ADMIN_DATA'
  | 'SUPER_ADMIN'
  | 'DEVELOPER';

/** The signed-in user (`GET /api/account/me`, login and sign-up answers). */
export interface Account {
  id: string;
  email: string;
  /** `null` until the address is confirmed: paying, booking and writing then wait. */
  emailVerifiedAt: string | null;
  role: Role;
  firstName: string;
  lastName: string;
  phone: string | null;
  nationality: string | null;
  preferredLanguage: string;
  profileId: string | null;
  createdAt: string;
}

export interface SessionAnswer {
  user: Account;
  expiresAt: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  nationality?: string | null;
  preferredLanguage?: string | null;
  role: 'CLIENT' | 'ARTISAN' | 'GUIDE';
  artisan?: {
    craftCategory: string;
    city?: string | null;
    cooperativeId?: string | null;
    cooperativeName?: string | null;
    exportEligible?: boolean;
  };
  guide?: { city?: string | null; languages?: string[] };
}

/** A change of address that waits for its link; the fields are `null` together when none does. */
export interface EmailChange {
  newEmail: string | null;
  askedAt: string | null;
  expiresAt: string | null;
}

/** The two kinds of mail a person can switch off. */
export interface EmailPreferences {
  reviews: boolean;
  messages: boolean;
}

export interface AccountFields {
  firstName: string;
  lastName: string;
  phone: string | null;
  nationality: string | null;
  preferredLanguage: string | null;
}

/** A postal address (client shipping address, workshop meeting place). */
export interface Address {
  id: string | null;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  postalCode: string | null;
  countryCode: string;
  isDefault: boolean | null;
}

export type AddressRequest = Omit<Address, 'id' | 'isDefault'> & { isDefault?: boolean };

export interface ClientProfile {
  id: string;
  account: {
    userId: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    nationality: string | null;
    preferredLanguage: string;
    createdAt: string;
  };
  addresses: Address[];
  createdAt: string;
}

export interface CooperativeSummary {
  id: string;
  name: string;
  city: string | null;
}
