/**
 * Server-side renders read the API over the Docker network when `API_INTERNAL_URL` is set
 * (deploy/docker-compose.prod.yml), instead of leaving the host and coming back through
 * Traefik. Read at run time; the browser always uses the public `environment.apiUrl`.
 */
export const internalApi = (process.env['API_INTERNAL_URL'] ?? '').trim().replace(/\/+$/, '');
