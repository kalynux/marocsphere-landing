import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { Session } from '../auth/session';
import { Departure } from '../models/departure';
import { enc } from './catalog.service';

const PUBLIC = '/public/departures';
const MINE = '/client/departures';

/** Outings on a fixed date (`docs/client/departures.md`). Nothing is paid on MarocSphere. */
@Injectable({ providedIn: 'root' })
export class DeparturesService {
  private readonly api = inject(Api);
  private readonly session = inject(Session);

  list(query: Query): Observable<Page<Departure>> {
    return this.api.page(PUBLIC, query);
  }

  mine(): Observable<Departure[]> {
    return this.api.get(MINE);
  }

  one(id: string): Observable<Departure> {
    return this.api.get(`${this.session.isClient() ? MINE : PUBLIC}/${enc(id)}`);
  }

  /** Says that the person is 18 or older. */
  join(id: string, people: number, note: string | null): Observable<Departure> {
    return this.api.post(`${MINE}/${enc(id)}/seat`, { people, note, adult: true });
  }

  leave(id: string): Observable<unknown> {
    return this.api.delete(`${MINE}/${enc(id)}/seat`);
  }
}
