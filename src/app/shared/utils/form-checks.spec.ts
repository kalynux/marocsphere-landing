import { FormControl, FormGroup } from '@angular/forms';
import { NEW_PASSWORD, markRefused } from './form-checks';

describe('NEW_PASSWORD', () => {
  const check = (value: string) => new FormControl(value, NEW_PASSWORD).errors;

  it('takes 8 to 72 characters', () => {
    expect(check('1234567')).toHaveProperty('minlength');
    expect(check('12345678')).toBeNull();
    expect(check('x'.repeat(73))).toHaveProperty('maxlength');
  });

  it('counts bytes: an accented letter is two', () => {
    expect(check('é'.repeat(36))).toBeNull();
    expect(check('é'.repeat(37))).toHaveProperty('maxlength');
  });
});

describe('markRefused', () => {
  it('marks the fields the API names', () => {
    const form = new FormGroup({ email: new FormControl('a'), craft: new FormControl('b') });
    expect(markRefused(form, { email: 'x', 'artisan.craftCategory': 'y' }, { 'artisan.craftCategory': 'craft' })).toBe(true);
    expect(form.controls.email.hasError('refused')).toBe(true);
    expect(form.controls.craft.touched).toBe(true);
  });

  it('says when no field of the form is concerned', () => {
    expect(markRefused(new FormGroup({}), { other: 'x' })).toBe(false);
  });
});
