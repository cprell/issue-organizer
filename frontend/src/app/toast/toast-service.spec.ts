import { TestBed } from '@angular/core/testing';
import { TOAST_DURATION_MS, ToastService } from './toast-service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = TestBed.inject(ToastService);
  });

  afterEach(() => vi.useRealTimers());

  const messages = () => service.toasts().map((toast) => toast.message);

  it('shows error messages in the order they come', () => {
    service.error('first');
    service.error('second');

    expect(messages()).toEqual(['first', 'second']);
  });

  it('closes a message by itself after a while', () => {
    service.error('first');
    vi.advanceTimersByTime(TOAST_DURATION_MS / 2);
    service.error('second');

    vi.advanceTimersByTime(TOAST_DURATION_MS / 2);

    expect(messages()).toEqual(['second']);
  });

  it('closes a message on request', () => {
    service.error('first');
    service.error('second');

    service.dismiss(service.toasts()[0].id);

    expect(messages()).toEqual(['second']);
  });
});
