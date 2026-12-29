import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, booleanAttribute, computed, inject, input, linkedSignal } from '@angular/core';
import { PhotoSizes } from '@core/models/catalog';
import { imageOr } from '@shared/utils/display.utils';

/** An empty picture. */
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/** How wide a card's photo is on the page: one, two, then three cards on a line. */
export const CARD_WIDTH = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw';

/** The addresses with their widths, for the browser to choose from. Two sizes of a small photo may be one file. */
export function photoSrcset(sizes: PhotoSizes): string {
  const byWidth = new Map([sizes.card, sizes.page, sizes.full].map((s) => [s.width, s.url]));
  return [...byWidth].map(([width, url]) => `${url} ${width}w`).join(', ');
}

/**
 * A photo of a product or an experience: the browser downloads the smallest size that is sharp
 * enough. It fills its host, which the page sizes. Without a photo, or when it fails, the stand-in.
 */
@Component({
  selector: 'app-photo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  // `srcset` and `sizes` before `src`: the other way round the browser starts the wrong download.
  template: `<img
    [attr.sizes]="srcset() ? width() : null" [attr.srcset]="srcset()"
    [attr.loading]="first() ? null : 'lazy'" [attr.fetchpriority]="first() ? 'high' : null" decoding="async"
    [attr.width]="shown()?.card?.width" [attr.height]="shown()?.card?.height"
    [src]="src()" [alt]="alt()" (error)="failed.set(true)"
    class="w-full h-full" [class.object-cover]="!whole()" [class.object-contain]="whole()" />`,
})
export class Photo {
  /** `coverSizes` or `images[].sizes`; `null` for a photo older than the sizes. */
  readonly sizes = input<PhotoSizes | null>();
  /** `coverUrl`, `images[].url` or `imageUrl`: shown when there are no sizes. */
  readonly url = input<string | null>();
  readonly alt = input('');
  /** The width of the photo on the page, as the `sizes` attribute writes it. */
  readonly width = input(CARD_WIDTH);
  /** The photo people wait for: loaded at once. */
  readonly first = input(false, { transform: booleanAttribute });
  /** The whole photo, never cropped. */
  readonly whole = input(false, { transform: booleanAttribute });

  /** Nothing in place of a photo that fails: a stand-in would pass for someone's own photo. */
  readonly noStandIn = input(false, { transform: booleanAttribute });

  protected readonly failed = linkedSignal({ source: this.url, computation: () => false });
  protected readonly shown = computed(() => (this.failed() ? null : (this.sizes() ?? null)));
  protected readonly srcset = computed(() => (this.shown() ? photoSrcset(this.shown()!) : null));
  protected readonly src = computed(() => this.shown()?.card.url ?? imageOr(this.failed() ? null : this.url(), this.noStandIn() ? BLANK : undefined));

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef);
    // A photo of the server's page may fail before the app starts listening.
    afterNextRender(() => {
      const img = host.nativeElement.querySelector('img');
      if (img?.getAttribute('src') && img.complete && img.naturalWidth === 0) this.failed.set(true);
    });
  }
}
