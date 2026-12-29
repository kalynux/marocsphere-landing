import { Directive, ElementRef, effect, inject, input } from '@angular/core';

/** `<div [appStickToEnd]="lastMessageId">`: shows the end of a chat when it opens and when a message arrives. */
@Directive({ selector: '[appStickToEnd]' })
export class StickToEnd {
  readonly appStickToEnd = input.required<string | undefined>();

  constructor() {
    const box = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    effect(() => {
      if (this.appStickToEnd()) requestAnimationFrame(() => (box.scrollTop = box.scrollHeight));
    });
  }
}
