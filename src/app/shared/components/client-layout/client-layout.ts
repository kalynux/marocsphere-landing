import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ClientHeader } from '../client-header/client-header';
import { SiteHeader } from '../site-header/site-header';
import { FxNote } from '../fx-note';
import { Session } from '@core/auth/session';

/**
 * The shell of the marketplace and the client area: the cockpit sidebar for a signed-in client,
 * the public header for everyone else (visitors browse the marketplace too, D-25).
 */
@Component({
  selector: 'app-client-layout',
  imports: [RouterOutlet, ClientHeader, SiteHeader, FxNote],
  templateUrl: './client-layout.html',
  styleUrls: ['./client-layout.css'],
})
export class ClientLayout {
  readonly isClient = inject(Session).isClient;
}
