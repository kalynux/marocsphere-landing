import { waitText } from './locale';

describe('waitText', () => {
  it('says the wait in the language of the page, rounded up', () => {
    expect(waitText(60, 'en')).toBe('1 minute');
    expect(waitText(61, 'en')).toBe('2 minutes');
    expect(waitText(30, 'fr').replace(/\s/g, ' ')).toBe('30 secondes');
    expect(waitText(3570, 'en')).toBe('60 minutes');
    expect(waitText(36000, 'en')).toBe('10 hours');
  });

  it('writes Arabic with the digits used in Morocco', () => {
    expect(waitText(240, 'ar')).toContain('4');
  });

  it('never says zero', () => {
    expect(waitText(0, 'en')).toBe('1 second');
  });
});
