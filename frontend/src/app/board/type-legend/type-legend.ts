import { Component, inject } from '@angular/core';
import { TicketTypeService } from '../data/ticket-type-service';
import { TypeLabel } from '../shared/type-label/type-label';

/** Lists the ticket types with their colors, so the colors of the cards can be read. */
@Component({
  selector: 'app-type-legend',
  imports: [TypeLabel],
  templateUrl: './type-legend.html',
})
export class TypeLegend {
  protected readonly types = inject(TicketTypeService).types;
}
