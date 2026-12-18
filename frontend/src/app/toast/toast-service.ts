import { Service, signal } from '@angular/core';

export interface Toast {
  readonly id: number;
  readonly message: string;
}

/** How long a toast stays before it closes by itself. */
export const TOAST_DURATION_MS = 5000;

/**
 * Short error messages in the corner of the screen, for failures the user did not cause by a
 * wrong input (the server refused or cannot be reached). Input errors are shown at the field.
 * `ToastHost` in the app shell shows the list.
 */
@Service()
export class ToastService {
  private readonly list = signal<Toast[]>([]);
  private nextId = 1;

  readonly toasts = this.list.asReadonly();

  /** Shows an error message; it closes by itself after TOAST_DURATION_MS or by its button. */
  error(message: string): void {
    const id = this.nextId++;
    this.list.update((toasts) => [...toasts, { id, message }]);
    setTimeout(() => this.dismiss(id), TOAST_DURATION_MS);
  }

  dismiss(id: number): void {
    this.list.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }
}
