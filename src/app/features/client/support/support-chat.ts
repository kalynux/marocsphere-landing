import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { MessagingService } from '@core/services/messaging.service';
import { Conversation, Message } from '@core/models/engagement';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { ChatThread } from '@shared/utils/chat-thread';
import { initials } from '@shared/utils/display.utils';

const POLL_MS = 5_000;

/** The client's conversation with MarocSphere support (one open at a time). */
@Component({
  selector: 'app-support-chat',
  imports: [TranslatePipe, DateTimePipe],
  templateUrl: './support-chat.html',
  styleUrls: ['./support-chat.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SupportChat implements OnInit {
  private readonly messaging = inject(MessagingService);

  readonly conversation = signal<Conversation | null>(null);
  readonly thread = new ChatThread(
    (id, q) => this.messaging.supportMessages(id, q),
    (id, body) => this.messaging.sendSupport(id, body),
  );
  readonly messageInput = signal('');
  readonly isLoading = signal(true);
  readonly loadError = signal(false);

  constructor() {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') this.thread.poll();
    }, POLL_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  ngOnInit(): void {
    this.connect();
  }

  connect(): void {
    this.isLoading.set(true);
    this.loadError.set(false);
    this.messaging.openSupport().subscribe({
      next: (conversation) => {
        this.conversation.set(conversation);
        this.thread.open(conversation.id);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.loadError.set(true);
      },
    });
  }

  supportName(): string {
    const c = this.conversation();
    return c?.with?.name || 'Support';
  }

  supportInitials(): string {
    return initials(this.supportName());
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
