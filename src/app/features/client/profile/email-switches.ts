import { Component, OnInit, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ErrorTexts } from '@core/api/error-texts';
import { AccountLinksService } from '@core/auth/account-links.service';
import { EmailPreferences } from '@core/models/account';
import { FormError } from '@shared/components/form-error/form-error';

/** The two kinds of mail a person can switch off. */
@Component({
  selector: 'app-email-switches',
  imports: [TranslatePipe, FormError],
  template: `
    <section class="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col gap-4 max-w-lg">
      <div>
        <h2 class="font-heading font-bold text-lg">{{ 'EMAIL_PREFERENCES.TITLE' | translate }}</h2>
        <p class="text-sm text-muted-foreground mt-1">{{ 'EMAIL_PREFERENCES.ALWAYS_SENT' | translate }}</p>
      </div>
      @if (preferences(); as p) {
        @for (row of rows; track row.kind) {
          <label class="flex items-start justify-between gap-4 p-4 rounded-2xl border border-border cursor-pointer">
            <span>
              <span class="block text-sm font-semibold">{{ row.name | translate }}</span>
              <span class="block text-xs text-muted-foreground mt-0.5">{{ row.text | translate }}</span>
            </span>
            <input type="checkbox" role="switch" class="mt-1 w-5 h-5 shrink-0 accent-primary" [checked]="p[row.kind]" [disabled]="saving()" (change)="toggle(row.kind, $event)" />
          </label>
        }
        @if (saved()) { <p class="text-sm text-emerald-700" role="status">{{ 'EMAIL_PREFERENCES.SAVED' | translate }}</p> }
      } @else if (loadFailed()) {
        <button type="button" (click)="load()" class="self-start underline text-sm font-semibold">{{ 'COMMON.RETRY' | translate }}</button>
      } @else {
        <p class="text-sm text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p>
      }
      <app-form-error [text]="error()" />
    </section>
  `,
})
export class EmailSwitches implements OnInit {
  private readonly links = inject(AccountLinksService);
  private readonly texts = inject(ErrorTexts);

  protected readonly rows = [
    { kind: 'reviews', name: 'EMAIL_PREFERENCES.REVIEWS', text: 'EMAIL_PREFERENCES.REVIEWS_TEXT' },
    { kind: 'messages', name: 'EMAIL_PREFERENCES.MESSAGES', text: 'EMAIL_PREFERENCES.MESSAGES_TEXT' },
  ] as const;
  readonly preferences = signal<EmailPreferences | null>(null);
  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly loadFailed = signal(false);
  readonly error = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loadFailed.set(false);
    this.error.set('');
    this.links.emailPreferences().subscribe({
      next: (p) => this.preferences.set(p),
      error: (err: unknown) => {
        this.loadFailed.set(true);
        this.error.set(this.texts.of(err));
      },
    });
  }

  toggle(kind: keyof EmailPreferences, event: Event): void {
    const before = this.preferences();
    if (!before || this.saving()) return;
    const box = event.target as HTMLInputElement;
    this.saving.set(true);
    this.saved.set(false);
    this.error.set('');
    this.links.saveEmailPreferences({ ...before, [kind]: box.checked }).subscribe({
      next: (p) => {
        this.preferences.set(p);
        this.saving.set(false);
        this.saved.set(true);
      },
      error: (err: unknown) => {
        box.checked = before[kind];
        this.saving.set(false);
        this.error.set(this.texts.of(err));
      },
    });
  }
}
