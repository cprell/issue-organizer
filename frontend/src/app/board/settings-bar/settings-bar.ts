import { Component, inject, signal } from '@angular/core';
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

  protected toggle(): void {
    this.open.update((open) => !open);
  }
}
