import { bootstrapApplication } from '@angular/platform-browser';

import { appConfig } from './app/app.config';
import { App } from './app/app';
import { reportBlockedAddresses, reportFromBrowser } from './app/core/errors/error-report';
// It also defines <iconify-icon>, the web component the templates use for icons (browser only).
import { registerIcons } from './app/core/icons/register-icons';

registerIcons();
reportBlockedAddresses();
bootstrapApplication(App, appConfig).catch((err) => {
  console.error(err);
  reportFromBrowser(err);
});
