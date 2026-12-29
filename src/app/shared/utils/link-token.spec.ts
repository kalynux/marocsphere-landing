import { takeHashToken } from './link-token';

describe('takeHashToken', () => {
  it('reads the token after the # and removes it from the address', () => {
    window.history.replaceState(null, '', '/verify-email#token=aB3.x-_=');
    expect(takeHashToken()).toBe('aB3.x-_=');
    expect(window.location.hash).toBe('');
    expect(window.location.pathname).toBe('/verify-email');
  });

  it('answers nothing without a token', () => {
    window.history.replaceState(null, '', '/verify-email#other');
    expect(takeHashToken()).toBe('');
  });
});
