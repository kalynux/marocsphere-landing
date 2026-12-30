import { Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { LanguageService } from '@core/i18n/language.service';

export interface LanguageOption {
  code: 'fr' | 'en' | 'ar';
  name: string;
}

@Component({
  selector: 'app-language-switcher',
  imports: [],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeDropdown()',
  },

  template: `
    <div class="ls-root" [class.ls-root--open]="isOpen()" [class.ls-root--up]="openUp()" #switcherWrap>
      <button
        type="button"
        class="ls-trigger"
        id="lang-switcher-trigger"
        aria-haspopup="true"
        [attr.aria-expanded]="isOpen()"
        [attr.aria-label]="'Change language, current: ' + currentLangName"
        (click)="toggleDropdown()">
        <span class="ls-trigger__label" dir="ltr">{{ currentLangCode }}</span>
        <iconify-icon class="ls-trigger__chevron" icon="lucide:chevron-down" aria-hidden="true"></iconify-icon>
      </button>

      @if (isOpen()) {
        <div class="ls-menu" role="menu" aria-labelledby="lang-switcher-trigger">
          @for (option of options; track option.code) {
            <button
              type="button"
              class="ls-menu__item"
              [class.ls-menu__item--active]="option.code === currentLang"
              role="menuitem"
              (click)="switchLanguage(option.code)">
              <span>{{ option.name }}</span>
              @if (option.code === currentLang) {
                <iconify-icon class="ls-menu__check" icon="lucide:check" aria-hidden="true"></iconify-icon>
              }
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
    .ls-root { position: relative; }

    .ls-trigger {
      display: inline-flex; align-items: center; gap: 6px;
      height: auto; padding: 0.5rem 1.25rem;
      border-radius: 8px;
      background: rgba(248, 245, 239, 0.9);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border: 1px solid rgba(231, 222, 212, 0.8);
      color: #2A241F;
      font-family: inherit; font-size: 0.8rem; font-weight: 600; line-height: 1;
      cursor: pointer; white-space: nowrap; justify-content: center;
      transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .ls-trigger:hover {
      background: #F9E9E3;
      color: #B93A25;
      box-shadow: 0 4px 14px rgba(42, 36, 31, 0.10);
    }
    .ls-trigger:focus-visible {
      outline: 2px solid #B93A25;
      outline-offset: 2px;
    }
    .ls-trigger__label {
      font-size: 13px; font-weight: 700; letter-spacing: 0.06em;
      line-height: 1; text-transform: uppercase;
      color: inherit; flex-shrink: 0; user-select: none;
    }
    .ls-trigger__chevron {
      font-size: 1rem; color: inherit; flex-shrink: 0;
      transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .ls-root--open .ls-trigger__chevron { transform: rotate(180deg); }

    .ls-menu {
      position: absolute; top: calc(100% + 8px); inset-inline-end: 0;
      min-width: 10rem; max-width: calc(100vw - 2rem);
      background: var(--card); border: 1px solid var(--border);
      border-radius: var(--radius); padding: 0.35rem;
      z-index: 300;
      box-shadow: 0 12px 40px rgba(3, 3, 3, 0.12);
      display: flex; flex-direction: column; gap: 0.15rem;
      animation: ls-menu-in 0.18s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .ls-menu__item {
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
      width: 100%; padding: 0.45rem 0.65rem;
      border: none; background: none; border-radius: 8px;
      color: var(--foreground); font-family: inherit; font-size: 0.82rem; font-weight: 500;
      text-align: start; cursor: pointer; white-space: nowrap;
      transition: background 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .ls-menu__item:hover { background: var(--muted); }
    .ls-menu__item:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
    .ls-menu__item--active { color: var(--primary); font-weight: 700; }
    .ls-menu__check { color: var(--primary); font-size: 1rem; flex-shrink: 0; }

    @keyframes ls-menu-in {
      from { opacity: 0; transform: translateY(-6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* In the client's side menu: the button fills its row, and the list has its exact width. */
    .ls-root--up .ls-trigger { width: 100%; padding-inline: 0.65rem; justify-content: space-between; }
    .ls-root--up .ls-menu {
      top: auto;
      bottom: calc(100% + 8px);
      inset-inline: 0;
      min-width: 0;
      animation: ls-menu-in-up 0.18s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes ls-menu-in-up {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    `,
  ],
})
export class LanguageSwitcherComponent {
  readonly isOpen = signal(false);

  /** Open the dropdown upward (e.g. when the trigger sits near the bottom of the viewport). */
  readonly openUp = input(false);

  private readonly languageService = inject(LanguageService);
  private readonly switcherWrap = viewChild<ElementRef<HTMLElement>>('switcherWrap');

  readonly options: LanguageOption[] = [
    { code: 'fr', name: 'Français' },
    { code: 'en', name: 'English' },
    { code: 'ar', name: 'العربية' },
  ];

  get currentLang(): string {
    return this.languageService.getCurrentLanguage();
  }

  get currentLangCode(): string {
    return this.currentLang.toUpperCase();
  }

  get currentLangName(): string {
    const current = this.currentLang;
    return this.options.find((option) => option.code === current)?.name ?? 'Français';
  }

  toggleDropdown(): void {
    this.isOpen.update((open) => !open);
  }

  switchLanguage(lang: string): void {
    this.languageService.setLanguage(lang);
    this.isOpen.set(false);
  }

  closeDropdown(): void {
    this.isOpen.set(false);
  }

  onDocumentClick(event: Event): void {
    if (!this.isOpen()) return;
    const wrap = this.switcherWrap();
    const target = event.target as Node;
    if (wrap && wrap.nativeElement.contains(target)) return;
    this.closeDropdown();
  }
}
