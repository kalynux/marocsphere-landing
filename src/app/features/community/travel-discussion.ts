import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, PLATFORM_ID, effect, inject, input, signal, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ErrorTexts } from '@core/api/error-texts';
import { TravelMessage } from '@core/models/travel-group';
import { TravelGroupsService } from '@core/services/travel-groups.service';
import { FormError } from '@shared/components/form-error/form-error';
import { ReportButton } from '@shared/components/report-button';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { ChatThread } from '@shared/utils/chat-thread';
import { StickToEnd } from '@shared/utils/stick-to-end';

const POLL_MS = 5_000;

/** What the members of a travel group say to each other. */
@Component({
  selector: 'app-travel-discussion',
  imports: [TranslatePipe, DateTimePipe, FormError, ReportButton, StickToEnd],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <div class="bg-card border border-border rounded-3xl flex flex-col overflow-hidden">
    <div class="h-[55dvh] min-h-72 overflow-y-auto p-4 flex flex-col gap-3" [appStickToEnd]="thread.messages().at(-1)?.id" role="log" [attr.aria-label]="'TRAVEL.DISCUSSION' | translate">
      @if (thread.hasOlder()) { <button type="button" (click)="thread.older()" class="self-center text-xs underline font-semibold">{{ 'TRAVEL.OLDER' | translate }}</button> }
      @if (thread.loading()) { <p class="m-auto text-sm text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p> }
      @else if (!thread.messages().length && !thread.error()) { <p class="m-auto text-sm text-muted-foreground text-center">{{ 'TRAVEL.NO_MESSAGE' | translate }}</p> }
      @for (m of thread.messages(); track m.id) {
      <div class="max-w-[85%] flex flex-col gap-1" [class]="m.mine ? 'self-end items-end' : 'self-start items-start'">
        <span class="text-xs text-muted-foreground flex items-center gap-1">@if (!m.mine) { <bdi class="font-semibold">{{ m.name || ('TRAVEL.A_TRAVELLER' | translate) }}</bdi> · } {{ m.createdAt | msDateTime }}
          @if (!m.mine && !m.hidden) { <app-report-button itemType="TRIP_MESSAGE" [itemId]="m.id" iconOnly /> }</span>
        <p dir="auto" class="px-4 py-2.5 rounded-2xl text-sm whitespace-pre-line break-words max-w-full" [class]="m.hidden ? 'border border-dashed border-border italic text-muted-foreground' : m.mine ? 'bg-primary text-primary-foreground' : 'bg-muted'">{{ m.hidden ? ('TRAVEL.MESSAGE_HIDDEN' | translate) : m.body }}</p>
      </div>
      }
    </div>
    <app-form-error [text]="thread.error()" class="px-4" />
    @if (open() && !thread.closed()) {
    <form class="p-3 border-t border-border flex items-end gap-2" (submit)="$event.preventDefault(); send()">
      <textarea rows="2" maxlength="2000" dir="auto" [value]="text()" (input)="text.set($any($event.target).value)" (keydown.enter)="enter($any($event))"
        [attr.aria-label]="'TRAVEL.WRITE' | translate" [placeholder]="'TRAVEL.WRITE' | translate" class="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-background border border-border text-sm resize-none"></textarea>
      <button type="submit" [disabled]="!text().trim() || thread.sending()" [attr.aria-label]="'TRAVEL.SEND' | translate" class="w-11 h-11 shrink-0 rounded-xl bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50"><iconify-icon icon="lucide:send" class="rtl:rotate-180"></iconify-icon></button>
    </form>
    <p class="px-4 pb-3 text-xs text-muted-foreground">{{ 'TRAVEL.KEPT' | translate }}</p>
    } @else { <p class="p-3 border-t border-border text-sm text-muted-foreground text-center">{{ 'TRAVEL.READ_ONLY' | translate }}</p> }
  </div>`,
})
export class TravelDiscussion {
  readonly groupId = input.required<string>();
  /** False: closed, over or hidden, it can only be read. */
  readonly open = input(true);

  private readonly groups = inject(TravelGroupsService);
  protected readonly thread = new ChatThread<TravelMessage>(
    (id, query) => this.groups.messages(id, query),
    (id, body) => this.groups.send(id, body),
    inject(ErrorTexts),
  );
  protected readonly text = signal('');

  constructor() {
    effect(() => {
      const id = this.groupId();
      untracked(() => this.thread.open(id));
    });
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') this.thread.poll();
    }, POLL_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected enter(event: KeyboardEvent): void {
    if (event.shiftKey || event.isComposing) return;
    event.preventDefault();
    void this.send();
  }

  protected async send(): Promise<void> {
    if (await this.thread.send(this.text())) this.text.set('');
  }
}
