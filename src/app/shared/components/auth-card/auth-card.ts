import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageSwitcherComponent } from '../language-switcher/language-switcher';

/** The card of the short account pages (the links of the mails, a forgotten password), like the sign-in's. */
@Component({
  selector: 'app-auth-card',
  imports: [RouterLink, TranslatePipe, LanguageSwitcherComponent],
  template: `
    <main class="page">
      <div class="card">
        <div class="flex items-center justify-between gap-4 mb-6">
          <a routerLink="/"><img src="/pics/LOGOPRINCIPALE.png" [alt]="'COMMON.BRAND_ALT' | translate" class="h-12 w-auto object-contain" /></a>
          <app-language-switcher />
        </div>
        <h1 class="text-2xl font-bold mb-4">{{ heading() | translate }}</h1>
        <ng-content />
      </div>
    </main>
  `,
  styles: `
    .page {
      min-height: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 12px;
      background: linear-gradient(rgba(245, 232, 218, 0.55), rgba(245, 232, 218, 0.55)), url('/images/br.png') center / cover no-repeat;
    }
    .card {
      width: min(480px, 100%);
      padding: clamp(20px, 6vw, 44px);
      background: #fff;
      border-radius: 24px;
      box-shadow: 0 24px 60px -12px rgba(100, 40, 20, 0.18), 0 8px 32px -8px rgba(0, 0, 0, 0.08);
    }
  `,
})
export class AuthCard {
  /** A translation key. */
  readonly heading = input.required<string>();
}
