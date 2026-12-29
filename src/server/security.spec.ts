import { NONCE_PLACEHOLDER, securePage, securityPolicy } from './security';

const API = 'https://api.example.test';

describe('security headers', () => {
  it('allows inline scripts by their nonce only, and no page to frame ours', () => {
    const policy = securityPolicy('abc', API);
    const script = policy.split('; ').find((d) => d.startsWith('script-src'))!;
    expect(script).toContain(`'nonce-abc'`);
    expect(script).not.toContain('unsafe');
    expect(policy).toContain(`connect-src 'self' ${API} `);
    expect(policy).toContain(`frame-ancestors 'none'`);
    expect(policy).not.toMatch(/ \*[ ;]/);
  });

  it('puts the same nonce in the page and in its policy, and forgets the size and the tag of the old text', () => {
    const page = `<app-root ngcspnonce="${NONCE_PLACEHOLDER}"></app-root><script nonce="${NONCE_PLACEHOLDER}">1</script>`;
    const { html, headers } = securePage(page, new Headers({ 'Content-Length': '9', ETag: '"x"', 'Content-Type': 'text/html' }), 'abc', API, false);
    expect(html).toBe('<app-root ngcspnonce="abc"></app-root><script nonce="abc">1</script>');
    expect(headers.get('Content-Security-Policy-Report-Only')).toContain(`'nonce-abc'`);
    expect(headers.has('Content-Security-Policy')).toBe(false);
    expect(headers.has('Content-Length') || headers.has('ETag')).toBe(false);
    expect(headers.get('Content-Type')).toBe('text/html');
  });

  it('blocks once it is enforced', () => {
    const { headers } = securePage('', new Headers(), 'abc', API, true);
    expect(headers.get('Content-Security-Policy')).toContain(`default-src 'self'`);
    expect(headers.has('Content-Security-Policy-Report-Only')).toBe(false);
  });
});
