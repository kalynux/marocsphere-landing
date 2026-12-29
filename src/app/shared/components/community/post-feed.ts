import { ChangeDetectionStrategy, Component, Signal, computed, effect, inject, input, untracked } from '@angular/core';
import { Query } from '@core/api/api';
import { Session } from '@core/auth/session';
import { Post } from '@core/models/community';
import { CommunityService } from '@core/services/community.service';
import { PagedList, pagedList } from '../../utils/paged-list';
import { ListFoot } from '../list-foot';
import { PostCard, PostEnd } from './post-card';

/** The posts of this question, newest first, asked again when it changes and once the client is known. In an injection context. */
export function postList(query: Signal<Query | null>): PagedList<Post> {
  const community = inject(CommunityService);
  const session = inject(Session);
  const list = pagedList<Post>((page) => community.posts({ ...untracked(query), page }), (post) => post.id);
  const key = computed(() => JSON.stringify(query()));
  let shown = '';
  effect(() => {
    const asked = key();
    session.isClient();
    if (asked === 'null') return;
    // The same posts with the client's own likes: what is shown stays meanwhile.
    untracked(() => list.reload(asked !== shown));
    shown = asked;
  });
  return list;
}

/** Posts under each other, with "load more". What it holds is shown when there is none. */
@Component({
  selector: 'app-post-feed',
  imports: [ListFoot, PostCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  template: `
    @for (post of list().items(); track post.id) { <app-post-card [post]="post" (ended)="ended(post, $event)" /> }
    @if (list().empty()) { <ng-content /> }
    <app-list-foot [list]="list()" />`,
})
export class PostFeed {
  readonly list = input.required<PagedList<Post>>();

  protected ended(post: Post, end: PostEnd): void {
    // Which other posts are theirs, only the API knows.
    if (end === 'blocked') this.list().reload();
    else this.list().drop((p) => p.id === post.id);
  }
}
