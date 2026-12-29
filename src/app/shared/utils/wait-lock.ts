import { DestroyRef, signal } from '@angular/core';

/** Keeps a button closed for the wait of a `429 RATE_LIMITED`: trying before it is refused too. */
export class WaitLock {
  readonly locked = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(destroyRef: DestroyRef) {
    destroyRef.onDestroy(() => clearTimeout(this.timer));
  }

  lock(seconds: number): void {
    clearTimeout(this.timer);
    this.locked.set(true);
    this.timer = setTimeout(() => this.locked.set(false), seconds * 1000);
  }

  open(): void {
    clearTimeout(this.timer);
    this.locked.set(false);
  }
}
