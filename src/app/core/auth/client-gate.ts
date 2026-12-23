import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map } from 'rxjs';
import { Session } from './session';
import { MessagingService } from '@core/services/messaging.service';

/**
 * Buttons on public pages that only a client may use (favourite, chat, book): a visitor is sent
 * to the login and brought back; a signed-in non-client gets `false` and the page says so.
 */
@Injectable({ providedIn: 'root' })
export class ClientGate {
  private readonly router = inject(Router);
  private readonly session = inject(Session);
  private readonly messaging = inject(MessagingService);

  allow(next: string = this.router.url): boolean {
    if (this.session.isClient()) return true;
    if (this.session.status() !== 'signed-in') {
      void this.router.navigate(['/login'], { queryParams: { next } });
    }
    return false;
  }

  /** Signed in with a role other than CLIENT (an artisan browsing the marketplace). */
  signedInOtherRole(): boolean {
    return this.session.status() === 'signed-in' && !this.session.isClient();
  }

  /** Opens (or finds) the conversation with a provider, then shows it in the client's inbox. */
  chatWith(providerType: 'ARTISAN' | 'GUIDE', providerId: string): Observable<void> {
    return this.messaging.open(providerType, providerId).pipe(
      map((conversation) => {
        void this.router.navigate(['/account/messages'], { queryParams: { conversation: conversation.id } });
      }),
    );
  }
}
