import { PhotoSizes } from './catalog';

interface Link {
  id: string;
  name: string | null;
  /** Their page can be opened. */
  onSite: boolean;
}

/** What is known of one object (`docs/client/passports.md`). */
export interface Passport {
  number: number;
  name: string;
  uniquePiece: boolean;
  coverUrl: string | null;
  coverSizes: PhotoSizes | null;
  /** `verifiedOn` is `null` when only the artisan says it. */
  facts: { kind: 'MAKER' | 'PLACE' | 'MATERIAL' | 'TECHNIQUE' | 'WORK_TIME'; value: string; declaredOn: string; verifiedOn: string | null }[];
  words: string | null;
  artisan: Link | null;
  cooperative: Link | null;
  product: Link;
  updatedAt: string;
}
