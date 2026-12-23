import { Role } from './account';
import { ExperienceCard, ProductCard, PublicArtisan, PublicGuide } from './catalog';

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
  with: { type: string; id: string; name: string };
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
  senderName: string;
  mine: boolean;
  body: string;
  createdAt: string;
}

export interface SupportConversation {
  id: string;
  requester: { role: Role; userId: string; name: string; email: string };
  agent: { id: string; userId: string; name: string } | null;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  lastMessageFromSupport: boolean;
  unread: number;
  open: boolean;
  closedAt: string | null;
  createdAt: string;
}

// ── Reviews ─────────────────────────────────────────────────────────────────

export interface ReviewTarget {
  type: 'ARTISAN' | 'GUIDE';
  id: string;
  name: string;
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

export interface AssistantMessage {
  id: string;
  role: 'USER' | 'ASSISTANT';
  body: string;
  sources: string[];
  intent: string | null;
  itinerary: ItineraryDraft | null;
  savedItineraryId: string | null;
  createdAt: string;
}

export interface ChatAnswer {
  conversation: AssistantConversation;
  message: AssistantMessage;
  reply: AssistantMessage;
}
