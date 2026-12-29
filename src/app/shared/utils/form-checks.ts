import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { FieldErrors } from '@core/api/api-error';

/** The API stores at most 72 bytes of a password; an accented letter counts for two, an Arabic one too. */
const passwordBytes: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  new TextEncoder().encode(String(control.value ?? '')).length > 72 ? { maxlength: true } : null;

/** A new password: 8 to 72 characters and at most 72 bytes. */
export const NEW_PASSWORD = [Validators.required, Validators.minLength(8), Validators.maxLength(72), passwordBytes];

/**
 * Marks the fields a `400 VALIDATION_ERROR` names. The API's messages are English, so the page
 * shows its own ("this value was refused"). False when no field of the form is concerned.
 */
export function markRefused(form: FormGroup, fields: FieldErrors, names: Record<string, string> = {}): boolean {
  let found = false;
  for (const path of Object.keys(fields)) {
    const control = form.get(names[path] ?? path);
    if (!control) continue;
    found = true;
    control.setErrors({ ...control.errors, refused: true });
    control.markAsTouched();
  }
  return found;
}
