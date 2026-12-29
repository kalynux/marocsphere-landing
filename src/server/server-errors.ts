import { ErrorHandler, Injectable, REQUEST, inject } from '@angular/core';
import { ErrorReporter, reportOf } from '@core/errors/error-report';
import { environment } from '@env/environment';
import { internalApi } from './internal-api';

/** `NODE_ENV=production` is set in the image: a build tried on a developer's computer sends nothing. */
const reporter = new ErrorReporter('LANDING_SERVER', internalApi || environment.apiUrl, environment.production && process.env['NODE_ENV'] === 'production');

/** An error of this server: a page it could not render, or one that broke while it rendered. */
export function reportFromServer(error: unknown, page: string): void {
  const report = reportOf(error);
  if (report) reporter.report({ ...report, page });
}

/** The error handler of the pages rendered here. */
@Injectable()
export class ServerErrorHandler extends ErrorHandler {
  private readonly request = inject(REQUEST, { optional: true });

  override handleError(error: unknown): void {
    super.handleError(error);
    reportFromServer(error, this.request ? new URL(this.request.url).pathname : '');
  }
}
