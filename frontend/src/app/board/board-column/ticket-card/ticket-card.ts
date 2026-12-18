import { Component, computed, inject, input, output } from '@angular/core';
import { Ticket } from '../../data/ticket';
import { TicketTypeService } from '../../data/ticket-type-service';
import { TYPE_COLOR_STYLES } from '../../shared/type-colors';
import { TypeLabel } from '../../shared/type-label/type-label';

/**
 * One ticket in a column: title, type label and the summary, tinted by type. The content is
 * shown only in the details, which the title opens (the column shows them).
 */
@Component({
  selector: 'app-ticket-card',
  imports: [TypeLabel],
  templateUrl: './ticket-card.html',
})
export class TicketCard {
  private readonly types = inject(TicketTypeService);

  readonly ticket = input.required<Ticket>();
  /** The title was clicked: show the ticket in full. */
  readonly openDetails = output<void>();

  /** Undefined only for a moment, e.g. while the types are still loading. */
  protected readonly type = computed(() => this.types.byId().get(this.ticket().typeId));

  protected readonly cardClass = computed(
    () => TYPE_COLOR_STYLES[this.type()?.color ?? 'GRAY'].card,
  );
}
