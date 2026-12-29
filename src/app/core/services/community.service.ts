import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { Session } from '../auth/session';
import { ImageView } from '../models/catalog';
import { Block, Group, OwnPost, Post, PostBody } from '../models/community';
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

  /** Mine, the last written first; `status` for the drafts or the published ones only. */
  myPosts(query: Query): Observable<Page<OwnPost>> {
    return this.api.page(`${MINE}/posts/mine`, query);
  }

  blocks(): Observable<Block[]> {
    return this.api.get(`${MINE}/blocks`);
  }

  /** By the block's id. */
  unblock(id: string): Observable<unknown> {
    return this.api.delete(`${MINE}/blocks/${enc(id)}`);
  }

  /** One of my own, a draft or not. */
  myPost(id: string): Observable<OwnPost> {
    return this.api.get(`${MINE}/posts/mine/${enc(id)}`);
  }

  createDraft(body: PostBody): Observable<OwnPost> {
    return this.api.post(`${MINE}/posts`, body);
  }

  changeDraft(id: string, body: PostBody): Observable<OwnPost> {
    return this.api.put(`${MINE}/posts/${enc(id)}`, body);
  }

  /** One at a time: two together are refused. */
  addPhoto(id: string, photo: File): Observable<ImageView> {
    const form = new FormData();
    form.append('file', photo);
    return this.api.post(`${MINE}/posts/${enc(id)}/images`, form);
  }

  orderPhotos(id: string, imageIds: string[]): Observable<ImageView[]> {
    return this.api.put(`${MINE}/posts/${enc(id)}/images/order`, { imageIds });
  }

  removePhoto(id: string, imageId: string): Observable<unknown> {
    return this.api.delete(`${MINE}/posts/${enc(id)}/images/${enc(imageId)}`);
  }

  publish(id: string): Observable<OwnPost> {
    return this.api.post(`${MINE}/posts/${enc(id)}/publish`);
  }

  removePost(id: string): Observable<null> {
    return this.api.delete(`${MINE}/posts/${enc(id)}`);
  }

  private reading(): string {
    return this.session.isClient() ? MINE : '/public/community';
  }
}
