import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { Block } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { FormError } from '@shared/components/form-error/form-error';
import { DatePipe } from '@shared/pipes/date-time.pipe';

/** The people whose posts the client no longer sees, the last blocked first. */
@Component({
  selector: 'app-blocked-people',
  imports: [TranslatePipe, DatePipe, FormError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <section class="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col gap-4">
    <div class="flex flex-col gap-1">
      <h2 class="font-heading font-bold text-lg">{{ 'COMMUNITY.BLOCKED_PEOPLE' | translate }}</h2>
      <p class="text-sm text-muted-foreground">{{ 'COMMUNITY.BLOCKED_TEXT' | translate }}</p>
    </div>
    <app-form-error [text]="error()" />
    @if (blocks(); as people) {
    <ul class="divide-y divide-border">
      @for (b of people; track b.id) {
      <li class="py-3 flex items-center justify-between gap-3 text-sm">
        <span class="min-w-0"><bdi class="block font-semibold truncate">{{ b.name || ('COMMUNITY.A_TRAVELLER' | translate) }}</bdi><span class="text-xs text-muted-foreground">{{ 'COMMUNITY.BLOCKED_SINCE' | translate: { date: (b.createdAt | msDate) } }}</span></span>
        <button type="button" (click)="unblock(b)" [disabled]="busy() === b.id" [attr.aria-label]="('COMMUNITY.UNBLOCK' | translate) + ' : ' + (b.name || ('COMMUNITY.A_TRAVELLER' | translate))" class="shrink-0 px-4 py-2 rounded-xl border border-border font-semibold hover:bg-muted disabled:opacity-60">{{ 'COMMUNITY.UNBLOCK' | translate }}</button>
      </li>
      } @empty { <li class="py-3 text-sm text-muted-foreground">{{ 'COMMUNITY.NOBODY_BLOCKED' | translate }}</li> }
    </ul>
    } @else if (error()) {
    <button type="button" (click)="load()" class="self-start underline text-sm font-semibold">{{ 'COMMON.RETRY' | translate }}</button>
    } @else {
    <p class="text-sm text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p>
    }
  </section>`,
})
export class BlockedPeople implements OnInit {
  private readonly community = inject(CommunityService);
  private readonly texts = inject(ErrorTexts);
  protected readonly blocks = signal<Block[] | null>(null);
  protected readonly busy = signal('');
  protected readonly error = signal('');

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.community.blocks().subscribe({
      next: (blocks) => this.blocks.set(blocks),
      error: (err: unknown) => this.error.set(this.texts.of(err, { COMMUNITY_DISABLED: 'COMMUNITY.OFF' })),
    });
  }

  protected unblock(block: Block): void {
    this.error.set('');
    this.busy.set(block.id);
    const gone = () => {
      this.busy.set('');
      this.blocks.update((all) => all?.filter((b) => b.id !== block.id) ?? null);
    };
    this.community.unblock(block.id).subscribe({
      next: gone,
      error: (err: unknown) => {
        if (ApiError.from(err).code === 'NOT_FOUND') return gone();
        this.busy.set('');
        this.error.set(this.texts.of(err));
      },
    });
  }
}
