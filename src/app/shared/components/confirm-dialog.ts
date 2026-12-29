import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/** A question before something that cannot be undone. Shown while it is in the page; Escape is "no". */
@Component({
  selector: 'app-confirm-dialog',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #window role="alertdialog" (cancel)="$event.preventDefault(); answer.emit(false)" aria-labelledby="confirm-question"
      class="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-card text-foreground p-6 shadow-2xl backdrop:bg-black/50 text-start">
      <p id="confirm-question" class="font-semibold break-words">{{ question() }}</p>
      <div class="mt-5 flex flex-wrap gap-2 text-sm font-semibold">
        <button type="button" (click)="answer.emit(true)" class="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground">{{ yes() | translate }}</button>
        <button type="button" autofocus (click)="answer.emit(false)" class="px-5 py-2.5 rounded-xl border border-border hover:bg-muted">{{ 'COMMON.CANCEL' | translate }}</button>
      </div>
    </dialog>`,
})
export class ConfirmDialog {
  /** Finished texts for the question, a key for the button. */
  readonly question = input.required<string>();
  readonly yes = input.required<string>();
  readonly answer = output<boolean>();
  private readonly window = viewChild.required<ElementRef<HTMLDialogElement>>('window');

  constructor() {
    afterNextRender(() => this.window().nativeElement.showModal());
  }
}
