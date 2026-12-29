import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { Session } from '../auth/session';
import { Block, Group, Post } from '../models/community';
import { enc } from './catalog.service';

const MINE = '/client/community';

/**
 * The travellers' posts, their likes and the interest groups (`docs/client/community.md`). A signed-in client reads
 * the same lists as a visitor with `liked`, `mine` and `joined`, and without the people they blocked.
 */
@Injectable({ providedIn: 'root' })
export class CommunityService {
  private readonly api = inject(Api);
  private readonly session = inject(Session);

  posts(query: Query): Observable<Page<Post>> {
    return this.api.page(`${this.reading()}/posts`, query);
  }

  post(id: string): Observable<Post> {
    return this.api.get(`${this.reading()}/posts/${enc(id)}`);
  }

  groups(): Observable<Group[]> {
    return this.api.get(`${this.reading()}/groups`);
  }

  /** By its id or its slug. */
  group(slug: string): Observable<Group> {
    return this.api.get(`${this.reading()}/groups/${enc(slug)}`);
  }

  setMembership(id: string, joined: boolean): Observable<Group> {
    const path = `${MINE}/groups/${enc(id)}/membership`;
    return joined ? this.api.put(path) : this.api.delete(path);
  }

  setLike(id: string, liked: boolean): Observable<{ liked: boolean; likeCount: number }> {
    const path = `${MINE}/posts/${enc(id)}/like`;
    return liked ? this.api.put(path) : this.api.delete(path);
  }

  /** The author of this post: their name is all the site knows of them. */
  blockAuthor(postId: string): Observable<Block> {
    return this.api.post(`${MINE}/blocks`, { postId });
  }

  removePost(id: string): Observable<null> {
    return this.api.delete(`${MINE}/posts/${enc(id)}`);
  }

  private reading(): string {
    return this.session.isClient() ? MINE : '/public/community';
  }
}
