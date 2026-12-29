import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, input, model, output, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SharedTrip } from '@core/models/itinerary';
import { CatalogService } from '@core/services/catalog.service';
import { ClientService } from '@core/services/client.service';
import { smallPicture } from '@shared/utils/small-picture';
import { facebookUrl, storyBlocks, storyPicture, whatsappUrl } from '@shared/utils/trip-share';

/** Shares a saved trip: nothing is public until the client makes the link, and they can take it back. */
@Component({
  selector: 'app-share-trip',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { '(document:keydown.escape)': 'closed.emit()' },
  template: `
    <div class="fixed inset-0 z-[500] flex items-center justify-center p-4 bg-black/60" (click)="closed.emit()">
      <div role="dialog" aria-modal="true" aria-labelledby="share-title" (click)="$event.stopPropagation()"
        class="w-full max-w-md max-h-full overflow-y-auto rounded-2xl border border-border bg-card p-6 text-start shadow-xl">
        <div class="flex items-start justify-between gap-4">
          <p id="share-title" class="text-lg font-bold">{{ 'SHARE.TITLE' | translate }}</p>
          <button type="button" (click)="closed.emit()" [attr.aria-label]="'SHARE.CLOSE' | translate" class="p-1 text-xl leading-none">×</button>
        </div>
        <p class="mt-2 text-sm text-muted-foreground">{{ 'SHARE.WHO_SEES' | translate }}</p>

        @if (!token()) {
          <button type="button" (click)="create()" [disabled]="busy()" class="mt-5 w-full px-4 py-3 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-60">{{ 'SHARE.CREATE' | translate }}</button>
        } @else {
          <div class="mt-5 flex gap-2">
            <input readonly dir="ltr" [value]="link()" [attr.aria-label]="'SHARE.LINK' | translate" class="min-w-0 flex-1 px-3 py-2 rounded-xl border border-border bg-muted text-xs" />
            <button type="button" (click)="copy()" class="px-3 py-2 rounded-xl border border-primary text-primary text-sm font-semibold">{{ (copied() ? 'SHARE.COPIED' : 'SHARE.COPY') | translate }}</button>
          </div>
          <div class="mt-3 grid grid-cols-2 gap-2 text-sm font-semibold text-center">
            <a [href]="whatsapp()" target="_blank" rel="noopener" class="px-3 py-3 rounded-xl text-white" style="background:#128C7E"><iconify-icon icon="simple-icons:whatsapp"></iconify-icon> WhatsApp</a>
            <a [href]="facebook()" target="_blank" rel="noopener" class="px-3 py-3 rounded-xl text-white" style="background:#1877F2"><iconify-icon icon="simple-icons:facebook"></iconify-icon> Facebook</a>
          </div>
          <button type="button" (click)="shareStory()" [disabled]="!picture()" class="mt-2 w-full px-3 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-60">
            <iconify-icon icon="simple-icons:instagram"></iconify-icon> {{ 'SHARE.STORY' | translate }}
          </button>
          @if (help(); as h) { <p class="mt-2 text-xs" role="status">{{ h | translate }}</p> }
          @if (preview(); as url) { <img [src]="url" [alt]="'SHARE.PICTURE' | translate" class="mx-auto mt-4 w-36 rounded-xl border border-border" /> }
          <button type="button" (click)="stop()" [disabled]="busy()" class="mt-4 text-sm text-red-700 underline disabled:opacity-60">{{ 'SHARE.STOP' | translate }}</button>
        }
        @if (failed()) { <p class="mt-3 text-sm text-red-700" role="alert">{{ 'SHARE.ERROR' | translate }}</p> }
      </div>
    </div>
  `,
})
export class ShareTrip implements OnInit, OnDestroy {
  readonly itineraryId = input.required<string>();
  readonly token = model.required<string | null>();
  readonly closed = output<void>();

  private readonly client = inject(ClientService);
  private readonly catalog = inject(CatalogService);
  private readonly translate = inject(TranslateService);
  private destroyed = false;

  protected readonly busy = signal(false);
  protected readonly failed = signal(false);
  protected readonly copied = signal(false);
  protected readonly help = signal<'SHARE.STORY_PHONE' | 'SHARE.STORY_COMPUTER' | null>(null);
  protected readonly picture = signal<File | null>(null);
  protected readonly preview = signal<string | null>(null);
  private readonly title = signal('');
  protected readonly link = computed(() => `${location.origin}/trips/${this.token()}`);
  private readonly text = computed(() => this.translate.instant('SHARE.MESSAGE', { title: this.title() }).trim() as string);
  protected readonly whatsapp = computed(() => whatsappUrl(this.text(), this.link()));
  protected readonly facebook = computed(() => facebookUrl(this.link()));

  ngOnInit(): void {
    if (this.token()) this.load();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
  }

  protected create(): void {
    this.start();
    this.client.shareItinerary(this.itineraryId()).subscribe({
      next: ({ shareToken }) => {
        this.busy.set(false);
        this.token.set(shareToken);
        this.load();
      },
      error: () => this.fail(),
    });
  }

  protected stop(): void {
    this.start();
    this.client.stopSharingItinerary(this.itineraryId()).subscribe({
      next: () => {
        this.busy.set(false);
        this.token.set(null);
        this.forgetPicture();
      },
      error: () => this.fail(),
    });
  }

  protected copy(): void {
    navigator.clipboard?.writeText(this.link()).then(
      () => this.copied.set(true),
      () => this.failed.set(true),
    );
  }

  /** On a phone, its own list opens (Instagram, Facebook, WhatsApp status); on a computer the picture is saved. */
  protected shareStory(): void {
    const file = this.picture();
    if (!file) return;
    // Before the list opens: a story takes the link as a sticker, never with the picture.
    this.copy();
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      this.help.set('SHARE.STORY_PHONE');
      navigator.share({ files: [file] }).catch(() => undefined);
      return;
    }
    this.help.set('SHARE.STORY_COMPUTER');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    // Once the browser has started to save it.
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  }

  private load(): void {
    this.catalog.sharedTrip(this.token()!).subscribe({ next: (trip) => void this.draw(trip), error: () => this.fail() });
  }

  private async draw(trip: SharedTrip): Promise<void> {
    this.title.set(trip.title);
    const blocks = storyBlocks(trip, (n) => this.translate.instant('SHARE.DAY', { n }) as string);
    const file = await storyPicture(trip.title, blocks, this.translate.instant('SHARE.INTRO') as string, location.host, document.documentElement.dir === 'rtl');
    const preview = file && (await smallPicture(file));
    if (!file || this.destroyed || !this.token()) return;
    this.forgetPicture();
    this.picture.set(file);
    this.preview.set(preview);
  }

  private forgetPicture(): void {
    this.picture.set(null);
    this.preview.set(null);
    this.help.set(null);
    this.copied.set(false);
  }

  private start(): void {
    this.busy.set(true);
    this.failed.set(false);
  }

  private fail(): void {
    this.busy.set(false);
    this.failed.set(true);
  }
}
