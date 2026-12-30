import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { ErrorTexts } from '@core/api/error-texts';
import { TravelGroup, TravelMember } from '@core/models/travel-group';
import { TravelGroupsService } from '@core/services/travel-groups.service';
import { ConfirmDialog } from '@shared/components/confirm-dialog';
import { FormError } from '@shared/components/form-error/form-error';
import { TRAVEL_ERRORS } from '@shared/utils/travel-errors';

/** Who travels; for the organiser, also who asks to. */
@Component({
  selector: 'app-travel-members',
  imports: [TranslatePipe, ConfirmDialog, FormError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <div class="bg-card border border-border rounded-3xl p-4 sm:p-5 flex flex-col gap-4">
    <app-form-error [text]="error()" />
    <ul class="divide-y divide-border">
      @for (m of sorted(); track m.id) {
      <li class="py-3 flex flex-wrap items-center gap-3">
        <span class="flex-1 min-w-40 text-sm"><bdi class="font-semibold">{{ m.name || ('TRAVEL.A_TRAVELLER' | translate) }}</bdi>
          @if (m.me) { ({{ 'TRAVEL.YOU' | translate }}) }
          @if (m.organiser) { <span class="ms-1 px-2 py-0.5 rounded-full bg-muted text-xs font-semibold">{{ 'TRAVEL.ORGANISER' | translate }}</span> }
          @if (m.status !== 'MEMBER') { <span class="ms-1 px-2 py-0.5 rounded-full border border-primary text-primary text-xs font-semibold">{{ (m.status === 'REQUESTED' ? 'TRAVEL.ASKS' : 'TRAVEL.INVITED') | translate }}</span> }
          @if (m.changeToAccept) { <span class="ms-1 px-2 py-0.5 rounded-full border border-border text-xs font-semibold">{{ 'TRAVEL.NOT_ANSWERED' | translate }}</span> }
          @if (m.note) { <span dir="auto" class="block mt-1 text-muted-foreground whitespace-pre-line break-words">{{ m.note }}</span> }
        </span>
        @if (group().organisedByMe && open() && m.status === 'REQUESTED') {
        <button type="button" (click)="act(groups.answer(group().id, m.id, true))" [disabled]="busy()" class="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-60">{{ 'TRAVEL.ACCEPT' | translate }}</button>
        <button type="button" (click)="act(groups.answer(group().id, m.id, false))" [disabled]="busy()" class="px-4 py-2 rounded-xl border border-border text-sm font-semibold hover:bg-muted disabled:opacity-60">{{ 'TRAVEL.DECLINE' | translate }}</button>
        }
        @if (!m.me) {
          @if (group().organisedByMe && open() && m.status === 'MEMBER') { <button type="button" (click)="asked.set({ member: m, what: 'GIVE' })" [disabled]="busy()" class="text-sm underline text-muted-foreground">{{ 'TRAVEL.GIVE' | translate }}</button>
          <button type="button" (click)="asked.set({ member: m, what: 'REMOVE' })" [disabled]="busy()" class="text-sm underline text-muted-foreground">{{ 'TRAVEL.REMOVE' | translate }}</button> }
          <button type="button" (click)="asked.set({ member: m, what: 'BLOCK' })" [disabled]="busy()" class="text-sm underline text-muted-foreground">{{ 'COMMUNITY.BLOCK' | translate }}</button>
        }
      </li>
      }
    </ul>
  </div>
  @if (asked(); as a) {
  <app-confirm-dialog [question]="'TRAVEL.' + a.what + '_QUESTION' | translate: { name: a.member.name || ('TRAVEL.A_TRAVELLER' | translate) }" [yes]="a.what === 'BLOCK' ? 'COMMUNITY.BLOCK' : 'TRAVEL.' + a.what" (answer)="answered($event)" />
  }`,
})
export class TravelMembers {
  readonly group = input.required<TravelGroup>();
  readonly open = input(true);
  /** Someone came or went: the group's own numbers changed. */
  readonly changed = output<void>();

  protected readonly groups = inject(TravelGroupsService);
  private readonly texts = inject(ErrorTexts);
  private readonly members = signal<TravelMember[]>([]);
  /** Who waits for an answer comes first. */
  protected readonly sorted = computed(() => [...this.members()].sort((a, b) => Number(b.status === 'REQUESTED') - Number(a.status === 'REQUESTED')));
  protected readonly asked = signal<{ member: TravelMember; what: 'GIVE' | 'REMOVE' | 'BLOCK' } | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    const id = computed(() => this.group().id);
    effect(() => {
      id();
      untracked(() => this.read());
    });
  }

  protected act(call: Observable<unknown>): void {
    this.busy.set(true);
    this.error.set('');
    call.subscribe({
      next: () => {
        this.read();
        this.changed.emit();
      },
      error: (err: unknown) => this.failed(err),
    });
  }

  protected answered(yes: boolean): void {
    const a = this.asked();
    this.asked.set(null);
    if (!yes || !a) return;
    const [group, member] = [this.group().id, a.member.id];
    if (a.what === 'GIVE') this.act(this.groups.give(group, member));
    else this.act(a.what === 'BLOCK' ? this.groups.block(group, member) : this.groups.remove(group, member));
  }

  private read(): void {
    this.groups.members(this.group().id).subscribe({
      next: (list) => {
        this.busy.set(false);
        this.members.set(list);
      },
      error: (err: unknown) => this.failed(err),
    });
  }

  private failed(err: unknown): void {
    this.busy.set(false);
    this.error.set(this.texts.of(err, TRAVEL_ERRORS));
  }
}
