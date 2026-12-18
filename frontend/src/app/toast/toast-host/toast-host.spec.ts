import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastService } from '../toast-service';
import { ToastHost } from './toast-host';

describe('ToastHost', () => {
  let fixture: ComponentFixture<ToastHost>;
  let element: HTMLElement;
  let service: ToastService;

  beforeEach(async () => {
    service = TestBed.inject(ToastService);
    fixture = TestBed.createComponent(ToastHost);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows each message as an alert and closes it with its button', async () => {
    service.error('Der Server ist nicht erreichbar.');
    service.error('Noch etwas.');
    await fixture.whenStable();

    const alerts = element.querySelectorAll('[role=alert]');
    expect([...alerts].map((a) => a.textContent?.trim())).toEqual([
      'Der Server ist nicht erreichbar.',
      'Noch etwas.',
    ]);

    alerts[0].querySelector('button')!.click();
    await fixture.whenStable();

    expect(element.querySelectorAll('[role=alert]')).toHaveLength(1);
  });
});
