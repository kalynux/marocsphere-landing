import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api } from '../api/api';
import { Passport } from '../models/passport';
import { enc } from './catalog.service';

const PASSPORTS = '/public/passports';

/** The passports of the objects (`docs/client/passports.md`). */
@Injectable({ providedIn: 'root' })
export class PassportsService {
  private readonly api = inject(Api);

  one(number: string): Observable<Passport> {
    return this.api.get(`${PASSPORTS}/${enc(number)}`);
  }

  ofProduct(productId: string): Observable<{ number: number; name: string }[]> {
    return this.api.get(PASSPORTS, { productId });
  }
}
