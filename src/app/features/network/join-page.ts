import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ErrorTexts } from '@core/api/error-texts';
import { PartnerKind } from '@core/models/network';
import { SeoService } from '@core/seo/seo.service';
import { PartnerSpaceService } from '@core/services/partner-space.service';
import { FormError } from '@shared/components/form-error/form-error';

type Job = 'GUIDE' | 'ARTISAN' | Exclude<PartnerKind, 'SHOWCASE'>;
const JOBS: readonly { job: Job; icon: string }[] = [
  { job: 'GUIDE', icon: 'lucide:compass' },
  { job: 'ARTISAN', icon: 'lucide:hammer' },
  { job: 'COOPERATIVE', icon: 'lucide:handshake' },
  { job: 'HOST', icon: 'lucide:house' },
  { job: 'AGENCY', icon: 'lucide:briefcase' },
  { job: 'AMBASSADOR', icon: 'lucide:share-2' },
  { job: 'ANIMATOR', icon: 'lucide:users' },
];

/** "Work with us" (server-rendered): what each one does. Guides and artisans open an account, the others write to the team. */
@Component({
  selector: 'app-join-page',
  imports: [RouterLink, TranslatePipe, FormError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <div class="min-h-full w-full bg-background text-foreground font-sans">
    <div class="max-w-5xl mx-auto px-4 lg:px-8 py-8 flex flex-col gap-6">
      <header class="flex flex-col gap-2 max-w-2xl">
        <h1 class="text-3xl font-heading font-bold">{{ 'JOIN.TITLE' | translate }}</h1>
        <p class="text-sm text-muted-foreground">{{ 'JOIN.SUBTITLE' | translate }}</p>
      </header>
      <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        @for (j of jobs; track j.job) {
        <li><button type="button" (click)="choose(j.job)" [attr.aria-pressed]="job() === j.job" class="w-full h-full p-5 rounded-3xl bg-card border text-start flex flex-col gap-2 hover:border-primary" [class]="job() === j.job ? 'border-primary shadow-sm' : 'border-border'">
          <iconify-icon [icon]="j.icon" class="text-2xl text-primary self-start"></iconify-icon>
          <span class="font-heading font-bold text-lg">{{ 'JOIN.' + j.job | translate }}</span>
          <span class="text-sm text-muted-foreground">{{ 'JOIN.' + j.job + '_TEXT' | translate }}</span>
        </button></li>
        }
      </ul>
      @if (job(); as j) {
      <section id="join-next" tabindex="-1" class="bg-card border border-border rounded-3xl p-5 sm:p-6 flex flex-col gap-4 max-w-2xl outline-none scroll-mt-24">
        <h2 class="text-xl font-heading font-bold">{{ 'JOIN.' + j | translate }}</h2>
        @if (j === 'GUIDE' || j === 'ARTISAN') {
        <p class="text-sm">{{ 'JOIN.ACCOUNT_TEXT' | translate }}</p>
        <a routerLink="/sign-up" [queryParams]="{ role: j }" class="self-start px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold">{{ 'JOIN.OPEN_ACCOUNT' | translate }}</a>
        } @else if (sent()) { <p role="status" class="p-4 rounded-2xl bg-muted text-sm">{{ 'JOIN.SENT' | translate }}</p> }
        @else {
        <form class="flex flex-col gap-4 text-sm" (submit)="$event.preventDefault(); send(j, name.value, city.value, contact.value, message.value)">
          <label class="flex flex-col gap-1 font-semibold">{{ (j === 'AMBASSADOR' || j === 'ANIMATOR' ? 'JOIN.YOUR_NAME' : 'JOIN.HOUSE_NAME') | translate }}
            <input #name required maxlength="80" dir="auto" autocomplete="off" class="px-3 py-2.5 rounded-xl bg-background border border-border font-normal" /></label>
          <label class="flex flex-col gap-1 font-semibold">{{ 'TRAVEL.CITY' | translate }}
            <input #city required maxlength="80" dir="auto" class="px-3 py-2.5 rounded-xl bg-background border border-border font-normal" /></label>
          <label class="flex flex-col gap-1 font-semibold">{{ 'JOIN.CONTACT' | translate }}
            <input #contact required maxlength="120" class="px-3 py-2.5 rounded-xl bg-background border border-border font-normal" /></label>
          @if (j === 'AGENCY') {
          <label class="flex flex-col gap-1 font-semibold">{{ 'JOIN.LICENCE' | translate }}
            <input [value]="number()" (input)="number.set($any($event.target).value)" required maxlength="60" class="px-3 py-2.5 rounded-xl bg-background border border-border font-normal" /></label>
          }
          <label class="flex flex-col gap-1 font-semibold">{{ 'JOIN.MESSAGE' | translate }}
            <textarea #message rows="4" maxlength="1000" dir="auto" class="px-3 py-2.5 rounded-xl bg-background border border-border font-normal resize-y"></textarea></label>
          <p class="text-xs text-muted-foreground">{{ 'JOIN.PRIVACY' | translate }}</p>
          <app-form-error [text]="error()" />
          <button type="submit" [disabled]="busy()" class="self-start px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50">{{ 'JOIN.SEND' | translate }}</button>
        </form>
        }
      </section>
      }
    </div>
  </div>`,
})
export class JoinPage {
  /** `?as=HOST`: a link to one of them. */
  readonly as = input<string>();

  private readonly space = inject(PartnerSpaceService);
  private readonly texts = inject(ErrorTexts);
  private readonly translate = inject(TranslateService);
  protected readonly jobs = JOBS;
  protected readonly job = linkedSignal<Job | null>(() => JOBS.find((j) => j.job === this.as())?.job ?? null);
  protected readonly number = signal('');
  protected readonly sent = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      this.translate.currentLang();
      this.translate.get(['JOIN.TITLE', 'JOIN.SUBTITLE']).subscribe((t: Record<string, string>) => {
        seo.clearJsonLd();
        seo.apply({ title: `${t['JOIN.TITLE']} | MarocSphere`, description: t['JOIN.SUBTITLE'], path: '/work-with-us' });
      });
    });
  }

  protected choose(job: Job): void {
    this.job.set(job);
    this.sent.set(false);
    this.error.set('');
    // On a phone, what comes next is below the seven choices.
    setTimeout(() => {
      const next = document.getElementById('join-next');
      next?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      next?.focus({ preventScroll: true });
    });
  }

  protected send(kind: PartnerKind, name: string, city: string, contact: string, message: string): void {
    const [n, c, how, licence] = [name.trim(), city.trim(), contact.trim(), this.number().trim()];
    if (!n || !c || !how || (kind === 'AGENCY' && !licence)) {
      this.error.set('JOIN.MISSING');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.space.apply({ kind, name: n, city: c, contact: how, licenceNumber: kind === 'AGENCY' ? licence : null, message: message.trim() || null }).subscribe({
      next: () => {
        this.busy.set(false);
        this.sent.set(true);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(this.texts.of(err));
      },
    });
  }
}
