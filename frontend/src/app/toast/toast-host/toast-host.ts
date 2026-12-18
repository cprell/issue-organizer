import { Component, inject } from '@angular/core';
import { TOAST_DURATION_MS, ToastService } from '../toast-service';

/**
 * Shows the toasts at the bottom right, above everything else. The z-index is higher than the
 * CDK overlay's (1000), so a message stays visible above an open dialog and its backdrop.
 */
@Component({
  selector: 'app-toast-host',
  templateUrl: './toast-host.html',
  host: { class: 'fixed right-4 bottom-4 z-[1100] flex w-[min(28rem,90vw)] flex-col gap-2' },
})
export class ToastHost {
  protected readonly toastService = inject(ToastService);
  /** The progress bar runs exactly as long as the toast stays. */
  protected readonly duration = TOAST_DURATION_MS;
}
