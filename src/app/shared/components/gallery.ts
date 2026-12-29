import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, booleanAttribute, computed, input, linkedSignal, signal, viewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ImageView } from '@core/models/catalog';
import { Photo } from './photo';

/** The photos of a product or an experience: a large one, the others under it, and any of them on the whole screen. */
@Component({
  selector: 'app-gallery',
  imports: [TranslatePipe, Photo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <div class="flex flex-col gap-4">
    <div class="relative rounded-2xl overflow-hidden bg-muted" [class]="shape()">
      @if (current(); as photo) {
      <button type="button" (click)="open()" class="block w-full h-full group cursor-zoom-in" [attr.aria-label]="'GALLERY.ENLARGE' | translate">
        <app-photo [sizes]="photo.sizes" [url]="photo.url" [alt]="alt()" [width]="width()" [noStandIn]="noStandIn()" first class="w-full h-full transition-transform duration-500 group-hover:scale-105" />
      </button>
      } @else {
      <app-photo [alt]="alt()" first class="w-full h-full" />
      }
      <ng-content />
      @if (images().length > 1) {
      <span class="absolute bottom-4 end-4 bg-black/60 text-white text-xs font-medium px-2.5 py-1 rounded-lg flex items-center gap-1 pointer-events-none">
        <iconify-icon icon="lucide:camera" class="text-xs"></iconify-icon> <span dir="ltr">{{ index() + 1 }} / {{ images().length }}</span>
      </span>
      }
    </div>
    @if (images().length > 1) {
    <div class="flex gap-3 overflow-x-auto pb-1">
      @for (img of images(); track img.id) {
      <button type="button" (click)="index.set($index)" [attr.aria-label]="'GALLERY.PHOTO' | translate: { number: $index + 1 }" [attr.aria-current]="$index === index()"
        class="shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all hover:opacity-90"
        [class.border-primary]="$index === index()" [class.border-transparent]="$index !== index()">
        <app-photo [sizes]="img.sizes" [url]="img.url" width="80px" [noStandIn]="noStandIn()" class="w-full h-full" />
      </button>
      }
    </div>
    }
  </div>

  <dialog #viewer (close)="full.set(false)" (keydown)="onKey($event)" [attr.aria-label]="alt()"
    class="m-0 w-screen h-dvh max-w-none max-h-none bg-black/90 text-white p-0">
    @if (full() && current(); as photo) {
    <div class="relative w-full h-full flex items-center justify-center p-4 sm:p-12" (click)="close()">
      <app-photo [sizes]="photo.sizes" [url]="photo.url" [alt]="alt()" width="100vw" [noStandIn]="noStandIn()" whole first class="w-full h-full" />
      <button type="button" (click)="close()" [attr.aria-label]="'COMMON.CLOSE' | translate"
        class="absolute top-4 end-4 w-11 h-11 rounded-full bg-black/60 flex items-center justify-center text-xl"><iconify-icon icon="lucide:x"></iconify-icon></button>
      @if (images().length > 1) {
      <button type="button" (click)="$event.stopPropagation(); step(-1)" [attr.aria-label]="'GALLERY.PREVIOUS' | translate"
        class="absolute start-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 flex items-center justify-center text-xl"><iconify-icon icon="lucide:chevron-left" class="rtl:rotate-180"></iconify-icon></button>
      <button type="button" (click)="$event.stopPropagation(); step(1)" [attr.aria-label]="'GALLERY.NEXT' | translate"
        class="absolute end-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 flex items-center justify-center text-xl"><iconify-icon icon="lucide:chevron-right" class="rtl:rotate-180"></iconify-icon></button>
      }
    </div>
    }
  </dialog>`,
})
export class Gallery {
  readonly images = input.required<ImageView[]>();
  readonly alt = input.required<string>();
  /** The width of the large photo on the page, as the `sizes` attribute writes it. */
  readonly width = input('(min-width: 1024px) 50vw, 100vw');
  /** The classes that give the large photo its shape. */
  readonly shape = input('aspect-square');
  readonly noStandIn = input(false, { transform: booleanAttribute });

  private readonly viewer = viewChild.required<ElementRef<HTMLDialogElement>>('viewer');
  protected readonly index = linkedSignal({ source: this.images, computation: () => 0 });
  protected readonly current = computed(() => this.images()[this.index()]);
  protected readonly full = signal(false);

  protected open(): void {
    this.full.set(true);
    this.viewer().nativeElement.showModal();
  }

  protected close(): void {
    this.viewer().nativeElement.close();
  }

  protected step(by: number): void {
    const count = this.images().length;
    this.index.update((i) => (i + by + count) % count);
  }

  protected onKey(event: KeyboardEvent): void {
    const forward = document.documentElement.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') this.step(event.key === forward ? 1 : -1);
  }
}
