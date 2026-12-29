import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { Session } from '@core/auth/session';
import { ReviewsService } from '@core/services/reviews.service';
import { PlatformReviewPrompt } from './platform-review-prompt';

describe('PlatformReviewPrompt', () => {
  const isClient = signal(false);
  const user = signal<{ id: string } | null>(null);
  const reviews = { shouldAskForPlatformReview: vi.fn(), askForPlatformReviewLater: vi.fn(), writePlatformReview: vi.fn() };
  let fixture: ComponentFixture<PlatformReviewPrompt>;
  let dialog: HTMLDialogElement;

  beforeEach(() => {
    isClient.set(false);
    user.set(null);
    vi.clearAllMocks();
    reviews.askForPlatformReviewLater.mockReturnValue(of(null));
    TestBed.configureTestingModule({
      imports: [PlatformReviewPrompt],
      providers: [provideTranslateService(), { provide: Session, useValue: { isClient, user } }, { provide: ReviewsService, useValue: reviews }],
    });
    fixture = TestBed.createComponent(PlatformReviewPrompt);
    dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
    // jsdom has no modal windows.
    dialog.showModal = vi.fn();
    dialog.close = () => dialog.dispatchEvent(new Event('close'));
    fixture.detectChanges();
  });

  const signIn = (id = 'u1') => {
    user.set({ id });
    isClient.set(true);
    fixture.detectChanges();
  };

  it('asks nothing for a visitor, and asks once per visit for a client', () => {
    expect(reviews.shouldAskForPlatformReview).not.toHaveBeenCalled();
    reviews.shouldAskForPlatformReview.mockReturnValue(of({ ask: false }));
    signIn();
    user.set({ id: 'u1' });
    fixture.detectChanges();
    expect(reviews.shouldAskForPlatformReview).toHaveBeenCalledTimes(1);
    expect(dialog.showModal).not.toHaveBeenCalled();
  });

  it('counts any closing without a review as "later"', () => {
    reviews.shouldAskForPlatformReview.mockReturnValue(of({ ask: true }));
    signIn();
    expect(dialog.showModal).toHaveBeenCalled();
    dialog.close();
    expect(reviews.askForPlatformReviewLater).toHaveBeenCalledTimes(1);
  });

  it('stays closed when the question fails', () => {
    reviews.shouldAskForPlatformReview.mockReturnValue(throwError(() => new Error('down')));
    signIn();
    expect(dialog.showModal).not.toHaveBeenCalled();
  });
});
