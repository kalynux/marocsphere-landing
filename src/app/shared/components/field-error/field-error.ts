import { Component, effect, input, signal } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

/** What is wrong with a field, under it, once the person left it or sent the form. */
@Component({
  selector: 'app-field-error',
  imports: [TranslatePipe],
  template: `@if (key(); as k) { <span class="block text-[11px] font-normal text-red-700 mt-1" role="alert">{{ k | translate }}</span> }`,
})
export class FieldError {
  readonly control = input.required<AbstractControl>();
  protected readonly key = signal('');

  constructor() {
    effect((onCleanup) => {
      const control = this.control();
      const read = () => this.key.set(control.touched ? messageOf(control) : '');
      read();
      const sub = control.events.subscribe(read);
      onCleanup(() => sub.unsubscribe());
    });
  }
}

function messageOf(control: AbstractControl): string {
  const errors = control.errors;
  if (!errors) return '';
  if (errors['required']) return 'COMMON.FIELD_REQUIRED';
  if (errors['email']) return 'COMMON.FIELD_EMAIL';
  if (errors['minlength']) return 'COMMON.FIELD_TOO_SHORT';
  if (errors['maxlength']) return 'COMMON.FIELD_TOO_LONG';
  return 'COMMON.FIELD_REFUSED';
}
