import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api } from '../api/api';
import { PartnerApplicationRequest, PartnerKind, PartnerMe, ShareRole, SpaceDeparture } from '../models/network';
import { enc } from './catalog.service';

const BASE = '/public/network';

/**
 * The private page of a partner (`docs/client/partner-space.md`): no account, the secret of their link goes in a header,
 * never in the address of a call.
 */
@Injectable({ providedIn: 'root' })
export class PartnerSpaceService {
  private readonly api = inject(Api);

  /** Who proposes a departure with this code; 404 when nobody does any more. */
  proposer(code: string): Observable<{ code: string; name: string; kind: PartnerKind }> {
    return this.api.get(`${BASE}/codes/${enc(code)}`);
  }

  apply(body: PartnerApplicationRequest): Observable<unknown> {
    return this.api.post(`${BASE}/applications`, body);
  }

  me(key: string): Observable<PartnerMe> {
    return this.api.get(`${BASE}/me`, undefined, head(key));
  }

  departures(key: string): Observable<SpaceDeparture[]> {
    return this.api.get(`${BASE}/departures`, undefined, head(key));
  }

  accept(key: string, id: string): Observable<SpaceDeparture> {
    return this.api.post(`${BASE}/departures/${enc(id)}/accept`, {}, head(key));
  }

  presence(key: string, id: string, seatId: string, people: number): Observable<SpaceDeparture> {
    return this.api.put(`${BASE}/departures/${enc(id)}/seats/${enc(seatId)}/presence`, { people }, head(key));
  }

  receipt(key: string, id: string, seatId: string, people: number): Observable<SpaceDeparture> {
    return this.api.post(`${BASE}/departures/${enc(id)}/seats/${enc(seatId)}/receipt`, { people }, head(key));
  }

  cancelReceipt(key: string, receiptId: string, text: string): Observable<unknown> {
    return this.api.post(`${BASE}/receipts/${enc(receiptId)}/cancel`, { text }, head(key));
  }

  /** `paidOn` null: not paid after all. */
  paid(key: string, id: string, role: ShareRole, paidOn: string | null): Observable<SpaceDeparture> {
    return this.api.put(`${BASE}/departures/${enc(id)}/shares/${role}`, { paidOn }, head(key));
  }

  report(key: string, id: string, text: string): Observable<unknown> {
    return this.api.post(`${BASE}/departures/${enc(id)}/reports`, { text }, head(key));
  }
}

const head = (key: string): Record<string, string> => ({ 'X-Partner-Key': key });
