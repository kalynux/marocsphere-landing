import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { AssistantConversation, AssistantMessage, ChatAnswer } from '../models/engagement';
import { enc } from './catalog.service';

/** The AI travel assistant (`docs/client/assistant.md`; the server runs it on n8n or a fake). */
@Injectable({ providedIn: 'root' })
export class AssistantService {
  private readonly api = inject(Api);

  conversations(query: Query = {}): Observable<Page<AssistantConversation>> {
    return this.api.page('/client/assistant/conversations', query);
  }

  create(title?: string): Observable<AssistantConversation> {
    return this.api.post('/client/assistant/conversations', { title: title || null });
  }

  rename(id: string, title: string): Observable<AssistantConversation> {
    return this.api.patch(`/client/assistant/conversations/${enc(id)}`, { title });
  }

  remove(id: string): Observable<null> {
    return this.api.delete(`/client/assistant/conversations/${enc(id)}`);
  }

  messages(id: string, query: Query = {}): Observable<AssistantMessage[]> {
    return this.api.get(`/client/assistant/conversations/${enc(id)}/messages`, query);
  }

  /** Without `conversationId` the server starts a conversation. */
  chat(message: string, conversationId?: string | null): Observable<ChatAnswer> {
    return this.api.post('/client/assistant/chat', { message, conversationId: conversationId ?? null });
  }

  /** Saves a reply's trip draft as an itinerary. */
  saveItinerary(messageId: string): Observable<{ id: string }> {
    return this.api.post(`/client/assistant/messages/${enc(messageId)}/itinerary`);
  }
}
