import { Component, computed, inject, input, output } from '@angular/core';
import { Ticket } from '../../data/ticket';
import { TicketTypeService } from '../../data/ticket-type-service';
import { TYPE_COLOR_STYLES } from '../../shared/type-colors';
import { TypeLabel } from '../../shared/type-label/type-label';

/** Where a move button sends a ticket: within its column, or into the next column. */
export type TicketDirection = 'up' | 'down' | 'left' | 'right';

/**
 * One ticket in a column: title, type label and the start of its content, tinted by type. The
 * title opens the details, the arrow buttons move it for keyboard users; the column does both.
 */
@Component({
  selector: 'app-ticket-card',
  imports: [TypeLabel],
  templateUrl: './ticket-card.html',
})
export class TicketCard {
  private readonly types = inject(TicketTypeService);

  readonly ticket = input.required<Ticket>();
  readonly canMoveUp = input(false);
  readonly canMoveDown = input(false);
  readonly canMoveLeft = input(false);
  readonly canMoveRight = input(false);

  readonly moveTo = output<TicketDirection>();
  /** The title was clicked: show the ticket in full. */
  readonly openDetails = output<void>();

  /** Undefined only for a moment, e.g. while the types are still loading. */
  protected readonly type = computed(() => this.types.byId().get(this.ticket().typeId));

  protected readonly cardClass = computed(
    () => TYPE_COLOR_STYLES[this.type()?.color ?? 'GRAY'].card,
  );

  protected readonly moveButtons = computed(() => {
    const title = this.ticket().title;
    return [
      { direction: 'up', symbol: '↑', enabled: this.canMoveUp(), label: 'nach oben' },
      { direction: 'down', symbol: '↓', enabled: this.canMoveDown(), label: 'nach unten' },
      { direction: 'left', symbol: '←', enabled: this.canMoveLeft(), label: 'in die linke Spalte' },
      {
        direction: 'right',
        symbol: '→',
        enabled: this.canMoveRight(),
        label: 'in die rechte Spalte',
      },
    ].map((button) => ({
      ...button,
      direction: button.direction as TicketDirection,
      label: `Ticket ${title} ${button.label} verschieben`,
    }));
  });
}
