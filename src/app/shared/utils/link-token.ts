/**
 * The token of a link sent by mail (`/reset-password#token=…`), as it is, and removes it from the
 * address bar: it must not stay in the history, be copied with the address or be logged.
 */
export function takeHashToken(): string {
  const token = /^#token=(.+)$/.exec(window.location.hash)?.[1] ?? '';
  if (window.location.hash) {
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }
  return token;
}
