import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { injectNotFound } from '@core/seo/not-found';

/** Any address we do not know: a real 404 for crawlers, and ways back for people. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink, TranslatePipe],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main class="min-h-[70vh] flex flex-col items-center justify-center gap-4 p-8 text-center">
      <iconify-icon icon="lucide:map-pin-off" class="text-6xl text-primary"></iconify-icon>
      <p class="text-6xl font-heading font-extrabold">404</p>
      <h1 class="text-2xl font-heading font-bold">{{ 'NOT_FOUND.TITLE' | translate }}</h1>
      <p class="text-sm text-muted-foreground max-w-md">{{ 'NOT_FOUND.TEXT' | translate }}</p>
      <div class="flex flex-wrap gap-3 justify-center mt-2">
        <a routerLink="/" class="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold">{{ 'NOT_FOUND.HOME' | translate }}</a>
        <a routerLink="/marketplace" class="px-5 py-2.5 rounded-xl border border-border text-sm font-semibold">{{ 'NOT_FOUND.MARKETPLACE' | translate }}</a>
      </div>
    </main>
  `,
})
export class NotFound {
  constructor() {
    injectNotFound()();
    const title = inject(Title);
    const translate = inject(TranslateService);
    translate.get('NOT_FOUND.TITLE').subscribe((t: string) => title.setTitle(`${t} | MarocSphere`));
  }
}
