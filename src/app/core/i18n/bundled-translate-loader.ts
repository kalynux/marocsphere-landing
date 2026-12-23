import { Injectable } from '@angular/core';
import { TranslateLoader, TranslationObject } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import ar from '../../../../public/assets/i18n/ar.json';
import en from '../../../../public/assets/i18n/en.json';
import fr from '../../../../public/assets/i18n/fr.json';

const BUNDLED: Record<string, TranslationObject> = { fr, en, ar };

/**
 * The server's translations, compiled into the server bundle (app.config.server.ts). Loading
 * them over HTTP, as the browser does, would make the SSR process fetch its own public URL
 * for every render, through Traefik and back.
 */
@Injectable()
export class BundledTranslateLoader implements TranslateLoader {
  getTranslation(lang: string): Observable<TranslationObject> {
    return of(BUNDLED[lang] ?? BUNDLED['fr']);
  }
}
