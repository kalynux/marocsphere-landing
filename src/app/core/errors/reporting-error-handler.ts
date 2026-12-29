import { ErrorHandler, Injectable } from '@angular/core';
import { reportFromBrowser } from './error-report';

/** Angular's own handler (the console), and a report to the team. The visitor sees nothing of it. */
@Injectable()
export class ReportingErrorHandler extends ErrorHandler {
  override handleError(error: unknown): void {
    super.handleError(error);
    reportFromBrowser(error);
  }
}
