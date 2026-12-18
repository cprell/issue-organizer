import { Component, inject } from '@angular/core';
import { TicketTypeService } from '../data/ticket-type-service';
import { AddColumnForm } from './add-column-form/add-column-form';
import { AddTypeForm } from './add-type-form/add-type-form';
import { TypeSettingsRow } from './type-settings-row/type-settings-row';

/**
 * The board settings: a form for a new column and the ticket types to create, change and delete.
 * The board page opens and closes it.
 */
@Component({
  selector: 'app-settings-panel',
  imports: [AddColumnForm, AddTypeForm, TypeSettingsRow],
  templateUrl: './settings-panel.html',
})
export class SettingsPanel {
  protected readonly types = inject(TicketTypeService).types;
}
