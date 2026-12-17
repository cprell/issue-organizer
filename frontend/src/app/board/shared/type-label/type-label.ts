import { Component, computed, input } from '@angular/core';
import { TicketType } from '../../data/ticket-type';
import { TYPE_COLOR_STYLES } from '../type-colors';

/** A ticket type as a small colored pill with its name, like a GitHub label. */
@Component({
  selector: 'app-type-label',
  templateUrl: './type-label.html',
})
export class TypeLabel {
  readonly type = input.required<TicketType>();

  protected readonly style = computed(() => TYPE_COLOR_STYLES[this.type().color]);
}
