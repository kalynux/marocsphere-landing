import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { Conversation, Message } from '../models/engagement';
import { enc } from './catalog.service';

/** Direct conversations with artisans and guides, and the support conversation (`docs/client/messages.md`, `support-chat.md`). */
@Injectable({ providedIn: 'root' })
export class MessagingService {
  private readonly api = inject(Api);

  conversations(query: Query = {}): Observable<Page<Conversation>> {
    return this.api.page('/client/conversations', query);
  }

  /** Finds or starts the conversation with an artisan or a guide. */
  open(providerType: 'ARTISAN' | 'GUIDE', providerId: string): Observable<Conversation> {
    return this.api.post('/client/conversations', { providerType, providerId });
  }

  conversation(id: string): Observable<Conversation> {
    return this.api.get(`/client/conversations/${enc(id)}`);
  }

  /** Marks the conversation read. `after` fetches only newer messages (polling). */
  messages(id: string, query: Query = {}): Observable<Message[]> {
    return this.api.get(`/client/conversations/${enc(id)}/messages`, query);
  }

  send(id: string, body: string): Observable<Message> {
    return this.api.post(`/client/conversations/${enc(id)}/messages`, { body });
  }

  /** My open support conversation, or a new one. */
  openSupport(): Observable<Conversation> {
    return this.api.post('/account/support/conversations');
  }

  supportConversation(id: string): Observable<Conversation> {
    return this.api.get(`/account/support/conversations/${enc(id)}`);
  }

  supportMessages(id: string, query: Query = {}): Observable<Message[]> {
    return this.api.get(`/account/support/conversations/${enc(id)}/messages`, query);
  }

  sendSupport(id: string, body: string): Observable<Message> {
    return this.api.post(`/account/support/conversations/${enc(id)}/messages`, { body });
  }
}
