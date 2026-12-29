import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { Session } from '@core/auth/session';
import { ReportsService } from '@core/services/reports.service';
import { ReportButton } from './report-button';

describe('ReportButton', () => {
  const status = signal('signed-in');
  const report = vi.fn();
  let fixture: ComponentFixture<ReportButton>;
  const page = () => fixture.nativeElement as HTMLElement;
  const showModal = HTMLDialogElement.prototype.showModal;

  beforeEach(() => {
    // jsdom has no modal windows.
    HTMLDialogElement.prototype.showModal = vi.fn();
    status.set('signed-in');
    report.mockReset();
    TestBed.configureTestingModule({
      imports: [ReportButton],
      providers: [provideRouter([]), provideTranslateService(), { provide: Session, useValue: { status, waiting: signal(false) } }, { provide: ReportsService, useValue: { report } }],
    });
    fixture = TestBed.createComponent(ReportButton);
    fixture.componentRef.setInput('itemType', 'PRODUCT');
    fixture.componentRef.setInput('itemId', 'p1');
    fixture.detectChanges();
  });
  afterEach(() => (HTMLDialogElement.prototype.showModal = showModal));

  const start = () => {
    page().querySelector('button')!.click();
    fixture.detectChanges();
  };
  const choose = (reason: string) => {
    page().querySelector(`input[value=${reason}]`)!.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };
  const send = () => {
    page().querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
  };

  it('sends a visitor to the sign-in, and back to the page', () => {
    status.set('signed-out');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    start();
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { next: '/' } });
    expect(page().querySelector('dialog')).toBeNull();
  });

  it('needs a note with "something else"', () => {
    start();
    const submit = () => page().querySelector<HTMLButtonElement>('button[type=submit]')!;
    expect(submit().disabled).toBe(true);
    choose('SPAM');
    expect(submit().disabled).toBe(false);
    choose('OTHER');
    expect(submit().disabled).toBe(true);
  });

  it('says thank you once it is sent', () => {
    report.mockReturnValue(of({}));
    start();
    choose('SCAM');
    send();
    expect(report).toHaveBeenCalledWith('PRODUCT', 'p1', 'SCAM', null);
    expect(page().textContent).toContain('REPORT.SENT');
  });

  it('says that it is looked at already', () => {
    report.mockReturnValue(throwError(() => new ApiError('REPORT_ALREADY_OPEN', '', 409)));
    start();
    choose('SCAM');
    send();
    expect(page().textContent).toContain('REPORT.ALREADY_OPEN');
    expect(page().querySelector('form')).toBeNull();
  });
});
