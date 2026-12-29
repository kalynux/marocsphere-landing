import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { MessagingService } from '@core/services/messaging.service';
import { Conversation, Message } from '@core/models/engagement';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { ErrorTexts } from '@core/api/error-texts';
import { FormError } from '@shared/components/form-error/form-error';
import { ChatThread } from '@shared/utils/chat-thread';
import { StickToEnd } from '@shared/utils/stick-to-end';
import { initials } from '@shared/utils/display.utils';

const POLL_MS = 5_000;
/** How often the conversation itself is read: who answers, and whether support closed it. */
const STATE_POLL_MS = 20_000;

/** The client's conversation with MarocSphere support (one open at a time). */
@Component({
  selector: 'app-support-chat',
  imports: [TranslatePipe, DateTimePipe, FormError, StickToEnd],
  templateUrl: './support-chat.html',
  styleUrls: ['./support-chat.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SupportChat implements OnInit {
  private readonly messaging = inject(MessagingService);
  private readonly texts = inject(ErrorTexts);

  readonly conversation = signal<Conversation | null>(null);
  readonly thread = new ChatThread(
    (id, q) => this.messaging.supportMessages(id, q),
    (id, body) => this.messaging.sendSupport(id, body),
    this.texts,
  );
  readonly messageInput = signal('');
  readonly isLoading = signal(true);
  readonly loadError = signal('');
  readonly closed = computed(() => this.thread.closed() || this.conversation()?.open === false);

  constructor() {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') this.thread.poll();
    }, POLL_MS);
    const stateTimer = setInterval(() => {
      if (document.visibilityState === 'visible') this.refresh();
    }, STATE_POLL_MS);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      clearInterval(stateTimer);
    });
  }

  ngOnInit(): void {
    this.connect();
  }

  connect(): void {
    this.isLoading.set(true);
    this.loadError.set('');
    this.messaging.openSupport().subscribe({
      next: (conversation) => {
        this.conversation.set(conversation);
        this.thread.open(conversation.id);
        this.isLoading.set(false);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        this.loadError.set(this.texts.of(err));
      },
    });
  }

  private refresh(): void {
    const id = this.conversation()?.id;
    if (!id || this.closed()) return;
    this.messaging.supportConversation(id).subscribe({ next: (c) => this.conversation.set(c), error: () => undefined });
  }

  supportInitials(): string {
    return initials(this.conversation()?.with.name || 'MarocSphere');
  }

  async sendMessage(): Promise<void> {
    if (await this.thread.send(this.messageInput())) this.messageInput.set('');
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
}
