import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { Account, AccountFields, Address, AddressRequest, ClientProfile } from '../models/account';
import { Itinerary, ItineraryBody, ItinerarySummary } from '../models/itinerary';
import { Session } from '../auth/session';
import { enc } from './catalog.service';

/** The signed-in client: identity, password, addresses, saved itineraries. */
@Injectable({ providedIn: 'root' })
export class ClientService {
  private readonly api = inject(Api);
  private readonly session = inject(Session);

  profile(): Observable<ClientProfile> {
    return this.api.get('/client/me');
  }

  updateAccount(fields: AccountFields): Observable<Account> {
    return this.api.put<Account>('/account/me', fields).pipe(tap((a) => this.session.updated(a)));
  }

  /** Ends the other sessions (D-51). */
  changePassword(currentPassword: string, newPassword: string): Observable<null> {
    return this.api.put('/account/password', { currentPassword, newPassword });
  }

  addresses(): Observable<Address[]> {
    return this.api.get('/client/addresses');
  }

  addAddress(address: AddressRequest): Observable<Address> {
    return this.api.post('/client/addresses', address);
  }

  updateAddress(id: string, address: AddressRequest): Observable<Address> {
    return this.api.put(`/client/addresses/${enc(id)}`, address);
  }

  removeAddress(id: string): Observable<null> {
    return this.api.delete(`/client/addresses/${enc(id)}`);
  }

  itineraries(query: Query = {}): Observable<Page<ItinerarySummary>> {
    return this.api.page('/client/itineraries', query);
  }

  itinerary(id: string): Observable<Itinerary> {
    return this.api.get(`/client/itineraries/${enc(id)}`);
  }

  createItinerary(body: ItineraryBody): Observable<Itinerary> {
    return this.api.post('/client/itineraries', body);
  }

  /** The whole trip, as it is now: what is left out is removed. */
  saveItinerary(id: string, body: ItineraryBody): Observable<Itinerary> {
    return this.api.put(`/client/itineraries/${enc(id)}`, body);
  }

  deleteItinerary(id: string): Observable<null> {
    return this.api.delete(`/client/itineraries/${enc(id)}`);
  }

  /** Makes the public link, or answers the one there is. */
  shareItinerary(id: string): Observable<{ shareToken: string }> {
    return this.api.post(`/client/itineraries/${enc(id)}/share`);
  }

  stopSharingItinerary(id: string): Observable<null> {
    return this.api.delete(`/client/itineraries/${enc(id)}/share`);
  }
}
