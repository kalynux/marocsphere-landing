import { ImageView, PhotoSizes } from './catalog';

/** A text staff wrote in the three languages of the site. */
export interface LocalText {
  fr: string;
  en: string;
  ar: string;
}

/** What a post points at. */
export type PostTagType = 'LANDMARK' | 'GUIDE' | 'ARTISAN' | 'EXPERIENCE' | 'ITINERARY';

export interface PostTag {
  type: PostTagType;
  id: string;
  title: string;
  /** Of a trip only: its page is opened with it, not with `id`. */
  shareToken: string | null;
}

export interface PostGroup {
  id: string;
  slug: string;
  name: LocalText;
}

export interface Post {
  id: string;
  /** Plain text, as typed. `null` for photos alone. */
  text: string | null;
  images: ImageView[];
  author: { name: string | null };
  group: PostGroup | null;
  tags: PostTag[];
  likeCount: number;
  liked: boolean;
  mine: boolean;
  publishedAt: string;
}

/** My own post, drafts and hidden ones included. */
export interface OwnPost {
  id: string;
  status: 'DRAFT' | 'PUBLISHED';
  text: string | null;
  images: ImageView[];
  group: PostGroup | null;
  tags: PostTag[];
  likeCount: number;
  /** `automatic`: reported, staff are to look at it; `reason` is what staff wrote. */
  hidden: { at: string; reason: string | null; automatic: boolean } | null;
  createdAt: string;
  publishedAt: string | null;
}

export interface PostBody {
  text: string | null;
  groupId: string | null;
  tags: { type: PostTagType; id: string }[];
}

export interface Group {
  id: string;
  slug: string;
  name: LocalText;
  description: LocalText;
  cover: PhotoSizes | null;
  memberCount: number;
  postCount: number;
  joined: boolean;
}

/** Someone whose posts I no longer see. `id` is the block's. */
export interface Block {
  id: string;
  name: string | null;
  createdAt: string;
}
