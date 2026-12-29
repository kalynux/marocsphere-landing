import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, inject, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { ClientGate } from '@core/auth/client-gate';
import { Group } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { LocalTextPipe } from '../../pipes/local-text.pipe';
import { FormError } from '../form-error/form-error';

/** "Join" a group, or "Leave" it. A visitor signs in first, then comes back. */
@Component({
  selector: 'app-join-button',
  imports: [TranslatePipe, LocalTextPipe, FormError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'flex flex-col items-start gap-2' },
  template: `@let g = group();
    <button type="button" (click)="toggle()" [disabled]="busy()" [attr.aria-label]="((g.joined ? 'COMMUNITY.LEAVE' : 'COMMUNITY.JOIN') | translate) + ' : ' + (g.name | msLocal)"
      class="px-4 py-2.5 rounded-xl text-sm font-semibold border inline-flex items-center gap-2 disabled:opacity-60"
      [class]="g.joined ? 'border-border bg-card hover:bg-muted' : 'border-primary bg-primary text-primary-foreground'">
      <iconify-icon [icon]="g.joined ? 'lucide:check' : 'lucide:plus'"></iconify-icon> {{ (g.joined ? 'COMMUNITY.LEAVE' : 'COMMUNITY.JOIN') | translate }}
    </button>
    <app-form-error [text]="error()" />`,
})
export class JoinButton {
  readonly group = input.required<Group>();
  /** The group as it is after the change; `null` when it no longer exists. */
  readonly changed = output<Group | null>();

  private readonly community = inject(CommunityService);
  private readonly gate = inject(ClientGate);
  private readonly texts = inject(ErrorTexts);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected toggle(): void {
    this.error.set('');
    if (!this.gate.allow()) {
      if (this.gate.signedInOtherRole()) this.error.set('COMMON.CLIENTS_ONLY');
      return;
    }
    this.busy.set(true);
    this.community.setMembership(this.group().id, !this.group().joined).subscribe({
      next: (group) => {
        this.busy.set(false);
        this.changed.emit(group);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        if (ApiError.from(err).code === 'NOT_FOUND') this.changed.emit(null);
        else this.error.set(this.texts.of(err, { COMMUNITY_DISABLED: 'COMMUNITY.OFF' }));
      },
    });
  }
}
