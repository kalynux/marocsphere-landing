import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { Session } from '../auth/session';
import { StopKind } from '../models/itinerary';
import { TravelGroup, TravelGroupBody, TravelMember, TravelMessage, TravelProposal } from '../models/travel-group';
import { enc } from './catalog.service';

const MINE = '/client/community/trips';

/** Travelling together (`docs/client/travel-groups.md`). A visitor reads the list, without who organises. */
@Injectable({ providedIn: 'root' })
export class TravelGroupsService {
  private readonly api = inject(Api);
  private readonly session = inject(Session);

  list(query: Query): Observable<Page<TravelGroup>> {
    return this.api.page(this.reading(), query);
  }

  mine(): Observable<TravelGroup[]> {
    return this.api.get(`${MINE}/mine`);
  }

  one(id: string): Observable<TravelGroup> {
    return this.api.get(`${this.reading()}/${enc(id)}`);
  }

  create(body: TravelGroupBody): Observable<TravelGroup> {
    return this.api.post(MINE, body);
  }

  update(id: string, body: TravelGroupBody): Observable<TravelGroup> {
    return this.api.put(`${MINE}/${enc(id)}`, body);
  }

  close(id: string): Observable<TravelGroup> {
    return this.api.post(`${MINE}/${enc(id)}/close`);
  }

  /** Both say that the person is 18 or older. */
  ask(id: string, note: string | null): Observable<TravelGroup> {
    return this.api.post(`${MINE}/${enc(id)}/requests`, { note, adult: true });
  }

  acceptInvitation(id: string): Observable<TravelGroup> {
    return this.api.post(`${MINE}/${enc(id)}/invitation/accept`, { note: null, adult: true });
  }

  /** The reader still comes, after a change of city or dates. */
  acceptChange(id: string): Observable<TravelGroup> {
    return this.api.post(`${MINE}/${enc(id)}/change/accept`);
  }

  /** Leaves, takes the request back, or refuses the invitation. */
  leave(id: string): Observable<unknown> {
    return this.api.delete(`${MINE}/${enc(id)}/membership`);
  }

  members(id: string): Observable<TravelMember[]> {
    return this.api.get(`${MINE}/${enc(id)}/members`);
  }

  answer(id: string, memberId: string, yes: boolean): Observable<TravelMember[]> {
    return this.api.post(`${this.member(id, memberId)}/${yes ? 'accept' : 'decline'}`);
  }

  remove(id: string, memberId: string): Observable<TravelMember[]> {
    return this.api.delete(this.member(id, memberId));
  }

  /** The group is theirs from now on. */
  give(id: string, memberId: string): Observable<TravelMember[]> {
    return this.api.post(`${this.member(id, memberId)}/organiser`);
  }

  block(id: string, memberId: string): Observable<unknown> {
    return this.api.post(`${this.member(id, memberId)}/block`);
  }

  messages(id: string, query: Query): Observable<TravelMessage[]> {
    return this.api.get(`${MINE}/${enc(id)}/messages`, query);
  }

  send(id: string, body: string): Observable<TravelMessage> {
    return this.api.post(`${MINE}/${enc(id)}/messages`, { body });
  }

  proposals(id: string): Observable<TravelProposal[]> {
    return this.api.get(`${MINE}/${enc(id)}/proposals`);
  }

  propose(id: string, body: { day: number | null; kind: StopKind; refId: string | null; title: string | null }): Observable<TravelProposal> {
    return this.api.post(`${MINE}/${enc(id)}/proposals`, body);
  }

  vote(id: string, proposalId: string, wanted: boolean): Observable<TravelProposal> {
    const path = `${MINE}/${enc(id)}/proposals/${enc(proposalId)}/vote`;
    return wanted ? this.api.put(path) : this.api.delete(path);
  }

  keep(id: string, proposalId: string, kept: boolean): Observable<TravelProposal> {
    return this.api.put(`${MINE}/${enc(id)}/proposals/${enc(proposalId)}/kept`, { kept });
  }

  removeProposal(id: string, proposalId: string): Observable<unknown> {
    return this.api.delete(`${MINE}/${enc(id)}/proposals/${enc(proposalId)}`);
  }

  /** What is kept, written in the client's own trips. */
  copy(id: string): Observable<{ itineraryId: string }> {
    return this.api.post(`${MINE}/${enc(id)}/itinerary`);
  }

  private member(id: string, memberId: string): string {
    return `${MINE}/${enc(id)}/members/${enc(memberId)}`;
  }

  private reading(): string {
    return this.session.isClient() ? MINE : '/public/community/trips';
  }
}
