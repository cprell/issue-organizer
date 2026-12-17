import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { TicketTypeService } from '../data/ticket-type-service';
import { TypeLegend } from '../type-legend/type-legend';
import { AddTypeForm } from './add-type-form/add-type-form';
import { TypeSettingsRow } from './type-settings-row/type-settings-row';

/**
 * The bar above the board: the legend of the ticket types and a button that opens a panel in
 * which the types are created, changed and deleted.
 */
@Component({
  selector: 'app-settings-bar',
  imports: [AddTypeForm, TypeLegend, TypeSettingsRow],
  templateUrl: './settings-bar.html',
})
export class SettingsBar {
  protected readonly types = inject(TicketTypeService).types;
  protected readonly open = signal(false);

  private readonly heading = viewChild.required<ElementRef<HTMLHeadingElement>>('heading');

  protected toggle(): void {
    this.open.update((open) => !open);
  }

  /** The deleted type's row is gone; keep keyboard users inside the panel. */
  protected focusHeading(): void {
    this.heading().nativeElement.focus();
  }
}
