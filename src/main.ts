import { bootstrapApplication } from '@angular/platform-browser';
// <iconify-icon>, the web component the templates use for icons (browser only).
import 'iconify-icon';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { reportBlockedAddresses, reportFromBrowser } from './app/core/errors/error-report';

reportBlockedAddresses();
bootstrapApplication(App, appConfig).catch((err) => {
  console.error(err);
  reportFromBrowser(err);
});
