import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, booleanAttribute, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { Session } from '@core/auth/session';
import { REPORT_REASONS, ReportItemType, ReportReason, ReportsService } from '@core/services/reports.service';
import { FormError } from './form-error/form-error';

/** Answers that end the matter: the window then only says so. */
const OUTCOMES: Record<string, string> = {
  REPORT_ALREADY_OPEN: 'REPORT.ALREADY_OPEN',
  REPORT_LIMIT_REACHED: 'REPORT.LIMIT_REACHED',
  REPORT_NOT_ALLOWED: 'REPORT.NOT_ALLOWED',
  NOT_FOUND: 'REPORT.GONE',
  AUTH_FORBIDDEN: 'REPORT.FORBIDDEN',
};
let windows = 0;

/** "Report" and its window. A visitor signs in first, then comes back to the page. Never on what is the person's own. */
@Component({
  selector: 'app-report-button',
  imports: [TranslatePipe, FormError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <button type="button" (click)="start()" [attr.aria-label]="iconOnly() ? ('REPORT.REPORT' | translate) : null" [title]="iconOnly() ? ('REPORT.REPORT' | translate) : ''"
    class="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground" [class.p-1.5]="iconOnly()" [class.underline]="!iconOnly()">
    <iconify-icon icon="lucide:flag"></iconify-icon> @if (!iconOnly()) { {{ 'REPORT.REPORT' | translate }} }
  </button>
  @if (open()) {
  <dialog #window (close)="open.set(false)" [attr.aria-labelledby]="name"
    class="m-auto w-[calc(100%-2rem)] max-w-md max-h-[90dvh] rounded-3xl bg-card text-foreground p-6 shadow-2xl backdrop:bg-black/50 text-start">
    <div class="flex items-start justify-between gap-3 mb-4">
      <h2 [id]="name" class="font-heading font-bold text-xl">{{ 'REPORT.TITLE' | translate }}</h2>
      <button type="button" (click)="close()" [attr.aria-label]="'COMMON.CLOSE' | translate" class="w-9 h-9 shrink-0 rounded-full bg-muted flex items-center justify-center"><iconify-icon icon="lucide:x"></iconify-icon></button>
    </div>
    @if (outcome()) {
    <p class="text-sm mb-5" role="status">{{ outcome() | translate }}</p>
    <button type="button" (click)="close()" class="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold">{{ 'COMMON.CLOSE' | translate }}</button>
    } @else {
    <form class="flex flex-col gap-4 text-sm" (submit)="$event.preventDefault(); send()">
      <fieldset class="flex flex-col gap-1">
        <legend class="font-semibold mb-1">{{ 'REPORT.WHY' | translate }}</legend>
        @for (r of reasons; track r) {
        <label class="flex items-center gap-3 py-1.5 cursor-pointer">
          <input type="radio" [name]="name + '-reason'" [value]="r" [checked]="reason() === r" (change)="reason.set(r)" class="w-4 h-4 shrink-0 accent-primary" />
          {{ 'REPORT.REASON_' + r | translate }}
        </label>
        }
      </fieldset>
      <label class="flex flex-col gap-1 font-semibold">
        <span>{{ 'REPORT.NOTE' | translate }} @if (!noteNeeded()) { <span class="font-normal text-muted-foreground">({{ 'COMMON.OPTIONAL' | translate }})</span> }</span>
        <textarea rows="3" maxlength="1000" [required]="noteNeeded()" [value]="note()" (input)="note.set($any($event.target).value)"
          class="border border-border rounded-xl px-3 py-2 bg-background resize-y font-normal"></textarea>
      </label>
      <p class="text-xs text-muted-foreground">{{ (itemType() === 'MESSAGE' ? 'REPORT.MESSAGE_NOTICE' : itemType() === 'TRIP_MESSAGE' ? 'REPORT.TRIP_MESSAGE_NOTICE' : 'REPORT.NOTICE') | translate }}</p>
      <app-form-error [text]="error()" />
      <div class="flex flex-wrap gap-2">
        <button type="submit" [disabled]="!complete() || sending()" class="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50">{{ 'REPORT.SEND' | translate }}</button>
        <button type="button" (click)="close()" class="px-5 py-2.5 rounded-xl border border-border font-semibold hover:bg-muted">{{ 'COMMON.CANCEL' | translate }}</button>
      </div>
    </form>
    }
  </dialog>
  }`,
})
export class ReportButton {
  readonly itemType = input.required<ReportItemType>();
  readonly itemId = input.required<string>();
  readonly iconOnly = input(false, { transform: booleanAttribute });

  private readonly reports = inject(ReportsService);
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  private readonly texts = inject(ErrorTexts);
  private readonly window = viewChild<ElementRef<HTMLDialogElement>>('window');

  protected readonly name = `report-${++windows}`;
  protected readonly reasons = REPORT_REASONS;
  protected readonly open = signal(false);
  protected readonly reason = signal<ReportReason | null>(null);
  protected readonly note = signal('');
  protected readonly noteNeeded = computed(() => this.reason() === 'OTHER');
  protected readonly complete = computed(() => !!this.reason() && (!this.noteNeeded() || this.note().trim() !== ''));
  protected readonly sending = signal(false);
  protected readonly error = signal('');
  protected readonly outcome = signal('');

  constructor() {
    effect(() => this.window()?.nativeElement.showModal());
  }

  protected start(): void {
    if (this.session.status() !== 'signed-in') {
      void this.router.navigate(['/login'], { queryParams: { next: this.router.url } });
      return;
    }
    this.reason.set(null);
    this.note.set('');
    this.error.set('');
    this.outcome.set('');
    this.open.set(true);
  }

  protected close(): void {
    this.window()?.nativeElement.close();
  }

  protected send(): void {
    const reason = this.reason();
    if (!reason || !this.complete() || this.sending()) return;
    this.sending.set(true);
    this.error.set('');
    this.reports.report(this.itemType(), this.itemId(), reason, this.note().trim() || null).subscribe({
      next: () => {
        this.sending.set(false);
        this.outcome.set('REPORT.SENT');
      },
      error: (err: unknown) => {
        this.sending.set(false);
        const outcome = OUTCOMES[ApiError.from(err).code];
        if (outcome) this.outcome.set(outcome);
        else this.error.set(this.texts.of(err));
      },
    });
  }
}
