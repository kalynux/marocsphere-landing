import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { MessagingService } from '@core/services/messaging.service';
import { Conversation, Message } from '@core/models/engagement';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { ErrorTexts } from '@core/api/error-texts';
import { FormError } from '@shared/components/form-error/form-error';
import { ReportButton } from '@shared/components/report-button';
import { ChatThread } from '@shared/utils/chat-thread';
import { StickToEnd } from '@shared/utils/stick-to-end';
import { initials } from '@shared/utils/display.utils';
import { AgoPipe } from '@shared/pipes/date-time.pipe';

const THREAD_POLL_MS = 5_000;
const LIST_POLL_MS = 20_000;

/** The client's conversations with artisans and guides (`?conversation=<id>` opens one). */
@Component({
  selector: 'app-client-chat',
  imports: [AgoPipe, TranslatePipe, DateTimePipe, RouterLink, FormError, ReportButton, StickToEnd],
  templateUrl: './client-chat.html',
  styleUrls: ['./client-chat.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ClientChat implements OnInit {
  private readonly messaging = inject(MessagingService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly texts = inject(ErrorTexts);

  readonly conversations = signal<Conversation[]>([]);
  readonly activeConversationId = signal<string | null>(null);
  readonly conversationSearch = signal('');
  readonly mobileChatOpen = signal(false);
  readonly isLoading = signal(true);
  readonly loadError = signal('');
  readonly messageInput = signal('');
  readonly thread = new ChatThread(
    (id, q) => this.messaging.messages(id, q),
    (id, body) => this.messaging.send(id, body),
    this.texts,
  );

  readonly activeConversation = computed(
    () => this.conversations().find((c) => c.id === this.activeConversationId()) ?? null,
  );
  readonly filteredConversations = computed(() => {
    const q = this.conversationSearch().trim().toLowerCase();
    return q ? this.conversations().filter((c) => (c.with.name ?? '').toLowerCase().includes(q)) : this.conversations();
  });

  readonly initials = initials;

  constructor() {
    const threadTimer = setInterval(() => {
      if (document.visibilityState === 'visible') this.thread.poll();
    }, THREAD_POLL_MS);
    const listTimer = setInterval(() => {
      if (document.visibilityState === 'visible') this.loadConversations(false);
    }, LIST_POLL_MS);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(threadTimer);
      clearInterval(listTimer);
    });
  }

  ngOnInit(): void {
    this.loadConversations(true, this.route.snapshot.queryParamMap.get('conversation'));
  }

  loadConversations(first = true, requested: string | null = null): void {
    if (first) {
      this.isLoading.set(true);
      this.loadError.set('');
    }
    this.messaging.conversations({ limit: 100 }).subscribe({
      next: (page) => {
        // Keep the open conversation's unread at 0: reading it marks it read on the server.
        const active = this.activeConversationId();
        this.conversations.set(page.items.map((c) => (c.id === active ? { ...c, unread: 0 } : c)));
        this.isLoading.set(false);
        if (!first) return;
        if (requested && !page.items.some((c) => c.id === requested)) {
          // Older than the first page: fetch it alone.
          this.messaging.conversation(requested).subscribe({
            next: (c) => {
              this.conversations.update((list) => [c, ...list]);
              this.selectConversation(c.id);
            },
          });
        } else if (requested) {
          this.selectConversation(requested);
        }
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        if (first) this.loadError.set(this.texts.of(err));
      },
    });
  }

  selectConversation(id: string): void {
    this.activeConversationId.set(id);
    this.mobileChatOpen.set(true);
    this.conversations.update((list) => list.map((c) => (c.id === id ? { ...c, unread: 0 } : c)));
    this.thread.open(id);
    void this.router.navigate([], { relativeTo: this.route, queryParams: { conversation: id }, replaceUrl: true });
  }

  backToConversations(): void {
    this.mobileChatOpen.set(false);
  }

  async sendMessage(): Promise<void> {
    const id = this.activeConversationId();
    const text = this.messageInput();
    if (await this.thread.send(text)) {
      this.messageInput.set('');
      this.conversations.update((list) =>
        list.map((c) =>
          c.id === id ? { ...c, lastMessagePreview: text.trim().slice(0, 120), lastMessageAt: new Date().toISOString(), lastMessageMine: true } : c,
        ),
      );
    }
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void this.sendMessage();
    }
  }

  isMyMessage(msg: Message): boolean {
    return msg.mine;
  }

  /** The person of a conversation closed their account: it can be read, not answered. */
  gone(c: Conversation): boolean {
    return c.with.name === null || this.thread.closed();
  }

  profileLink(c: Conversation): string[] | null {
    if (!c.with.name || !c.with.id) return null;
    if (c.with.type === 'ARTISAN') return ['/artisans', c.with.id];
    if (c.with.type === 'GUIDE') return ['/guides', c.with.id];
    return null;
  }
}
