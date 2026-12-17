import { TYPE_COLORS } from '../data/ticket-type';
import { TYPE_COLOR_STYLES } from './type-colors';

/** The palette as options for a color dropdown, with German names. */
export const COLOR_OPTIONS = TYPE_COLORS.map((color) => ({
  value: color,
  label: TYPE_COLOR_STYLES[color].label,
}));
