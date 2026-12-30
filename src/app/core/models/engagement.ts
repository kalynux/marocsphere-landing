import { Role } from './account';
import { ExperienceCard, ProductCard, PublicArtisan, PublicGuide } from './catalog';
import { PostGroup } from './community';

// ── Favorites ───────────────────────────────────────────────────────────────

export type FavoriteType = 'PRODUCT' | 'EXPERIENCE' | 'ARTISAN' | 'GUIDE';

export interface Favorite {
  id: string;
  itemType: FavoriteType;
  itemId: string;
  /** `false` when the item left the marketplace: `item` is then `null`. */
  available: boolean;
  item: ProductCard | ExperienceCard | PublicArtisan | PublicGuide | null;
  createdAt: string;
}

// ── Notifications ───────────────────────────────────────────────────────────

export type NotificationCategory =
  | 'RESERVATION'
  | 'REVIEW'
  | 'ORDER'
  | 'PAYMENT'
  | 'MESSAGE'
  | 'FAVORITE'
  | 'SYSTEM';

export interface AppNotification {
  id: string;
  kind: string;
  category: NotificationCategory;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  refType: string | null;
  refId: string | null;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}

// ── Messaging ───────────────────────────────────────────────────────────────

export interface Conversation {
  id: string;
  type: 'DIRECT' | 'SUPPORT';
  /** `name`: `null` once their account is closed, and for support before an agent answers. */
  with: { type: string; id: string | null; name: string | null };
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  lastMessageMine: boolean;
  unread: number;
  open: boolean;
  closedAt: string | null;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderRole: Role;
  senderName: string | null;
  mine: boolean;
  body: string;
  createdAt: string;
}

// ── Reviews ─────────────────────────────────────────────────────────────────

export interface ReviewTarget {
  type: 'ARTISAN' | 'GUIDE';
  id: string;
  /** `null` once their account is closed: they cannot be reviewed any more. */
  name: string | null;
}

export interface OwnReview {
  id: string;
  target: ReviewTarget;
  rating: number;
  comment: string | null;
  hidden: boolean;
  hiddenReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewToWrite {
  target: ReviewTarget;
  lastBookingEndAt: string | null;
}

export interface PlatformReview {
  id: string;
  rating: number;
  comment: string | null;
  authorName: string;
  role: Role;
  createdAt: string;
}

export interface OwnPlatformReview {
  id: string;
  rating: number;
  comment: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Assistant and itineraries ───────────────────────────────────────────────

export interface AssistantConversation {
  id: string;
  title: string | null;
  messageCount: number;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  createdAt: string;
}

export interface ItineraryDraft {
  title: string;
  startDate: string | null;
  notes: string | null;
  days: { city: string | null; note: string | null; stops: { kind: string; refId: string | null; title: string | null; time: string | null; note: string | null }[] }[];
}

/** A point of the assistant's answer. `MAP`: found on OpenStreetMap, not verified by the platform. */
export interface AssistantPlace {
  kind: string;
  refId: string | null;
  name: string;
  city: string | null;
  latitude: number;
  longitude: number;
  day: number | null;
  verified: boolean;
  /** An artisan's or a guide's own words; absent from an API that does not have them yet. */
  directions?: string | null;
  hours?: string | null;
}

/** What a reply can open. `PAGE`: one of the client's own pages, `refId` is its code. `group`: of a `GROUP` only. */
export interface AssistantLink {
  kind: string;
  refId: string;
  name: string | null;
  city: string | null;
  group: PostGroup | null;
}

export interface AssistantMessage {
  id: string;
  role: 'USER' | 'ASSISTANT';
  body: string;
  sources: string[];
  intent: string | null;
  itinerary: ItineraryDraft | null;
  /** Absent from an API older than this field. */
  places?: AssistantPlace[];
  /** The products it proposes, as they are on the marketplace now. Absent from an API older than this field. */
  products?: ProductCard[];
  /** Absent from an API older than this field. */
  links?: AssistantLink[];
  savedItineraryId: string | null;
  createdAt: string;
}

export interface ChatAnswer {
  conversation: AssistantConversation;
  message: AssistantMessage;
  reply: AssistantMessage;
}
