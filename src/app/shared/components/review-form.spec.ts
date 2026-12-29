import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { ReviewForm } from './review-form';

const TARGET = { type: 'ARTISAN' as const, id: 'a1', name: 'Fatima' };

describe('ReviewForm', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<ReviewForm>;
  const page = () => fixture.nativeElement as HTMLElement;
  const text = () => page().textContent ?? '';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ReviewForm],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslateService()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ReviewForm);
    fixture.componentRef.setInput('target', TARGET);
    fixture.detectChanges();
  });

  const mine = (reviews: unknown[]) => {
    http
      .expectOne((r) => r.url.endsWith('/client/reviews') && r.params.get('targetType') === 'ARTISAN' && r.params.get('targetId') === 'a1')
      .flush({ success: true, data: reviews, meta: { total: reviews.length, page: 1, limit: 1, pages: reviews.length } });
    fixture.detectChanges();
  };
  const submit = () => page().querySelector<HTMLButtonElement>('button[type=submit]')!;

  it('starts empty and waits for the stars', () => {
    mine([]);
    expect(text()).toContain('REVIEW_FORM.TITLE');
    expect(submit().disabled).toBe(true);
  });

  it('is filled in with my review, and says why staff hid it', () => {
    mine([{ id: 'r1', target: TARGET, rating: 4, comment: 'Beau travail', hidden: true, hiddenReason: 'Un numéro de téléphone', createdAt: '', updatedAt: '' }]);
    expect(text()).toContain('REVIEW_FORM.YOURS');
    expect(text()).toContain('REVIEW_FORM.HIDDEN_REASON');
    expect(page().querySelector('textarea')!.value).toBe('Beau travail');
    expect(page().querySelectorAll<HTMLInputElement>('input[type=radio]')[3].checked).toBe(true);
  });

  it('keeps what was typed when the API refuses', () => {
    mine([]);
    page().querySelectorAll<HTMLInputElement>('input[type=radio]')[4].dispatchEvent(new Event('change'));
    const comment = page().querySelector('textarea')!;
    comment.value = 'Très bien';
    comment.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    submit().click();
    const call = http.expectOne((r) => r.method === 'POST');
    expect(call.request.body).toEqual({ targetType: 'ARTISAN', targetId: 'a1', rating: 5, comment: 'Très bien' });
    call.flush({ success: false, error: { code: 'REVIEW_NOT_ALLOWED', message: '', statusCode: 409 } }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(text()).toContain('REVIEW_FORM.NOT_ALLOWED');
    expect(page().querySelector('textarea')!.value).toBe('Très bien');
  });
});
