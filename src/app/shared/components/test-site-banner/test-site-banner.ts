import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PlatformService } from '@core/services/platform.service';

/**
 * The "test site" banner, on every page while the API runs its stand-ins (D-49): on a preview
 * (D-73) and on a laptop. Production refuses every stand-in, so it never shows there.
 */
@Component({
  selector: 'app-test-site-banner',
  imports: [TranslatePipe],
  template: `@if (show()) {
    <p class="test-site" role="note">{{ 'TEST_SITE.BANNER' | translate }}</p>
  }`,
  styles: `
    .test-site {
      margin: 0;
      padding: 8px 16px;
      border-bottom: 1px solid #fcd34d;
      background: #fef3c7;
      color: #451a03;
      font-size: 14px;
      line-height: 1.4;
      text-align: center;
    }
  `,
})
export class TestSiteBanner {
  protected readonly show = inject(PlatformService).testSite;
}
