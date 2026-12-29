import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

/**
 * The browser tab of the pages whose title does not depend on data: a route's `title` is a
 * translation key. Public pages set theirs with SeoService, from what they show.
 */
@Injectable()
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly translate = inject(TranslateService);
  private key: string | undefined;

  constructor() {
    super();
    this.translate.onLangChange.subscribe(() => this.show());
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.key = this.buildTitle(snapshot);
    this.show();
  }

  private show(): void {
    const key = this.key;
    if (!key) return;
    this.translate.get(key).subscribe((text: string) => {
      // Another page may have opened while the translations were loading.
      if (key === this.key) this.title.setTitle(`${text} | MarocSphere`);
    });
  }
}
