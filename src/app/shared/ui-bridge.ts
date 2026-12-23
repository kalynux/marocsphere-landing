import { Injectable, signal } from '@angular/core';

/**
 * Lightweight bridge so the shared cockpit sidebar (rendered by
 * ClientLayout) can trigger dashboard-only UI actions owned by
 * DashClient (conversations overlay, new chat) without prop drilling.
 */
@Injectable({ providedIn: 'root' })
export class DashboardUiBridge {
  readonly historyToggle = signal(0);
  readonly newChat = signal(0);

  requestHistoryToggle(): void {
    this.historyToggle.update((n) => n + 1);
  }

  requestNewChat(): void {
    this.newChat.update((n) => n + 1);
  }
}
