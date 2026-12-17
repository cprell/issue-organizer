import { TypeColor } from '../data/ticket-type';

/** How one palette color looks in the UI. */
export interface TypeColorStyle {
  /** German name for the color dropdown. */
  label: string;
  /** The small dot in a type label. Decorative: the type name is always written next to it. */
  dot: string;
  /** Border, background and text of a type label. Text on the light tint passes WCAG AA. */
  pill: string;
  /** Left border and tint of a ticket card; the card text stays dark slate. */
  card: string;
}

// Tailwind finds classes by scanning the source, so every class is written out in full here
// instead of being built from the color name.
export const TYPE_COLOR_STYLES: Record<TypeColor, TypeColorStyle> = {
  RED: {
    label: 'Rot',
    dot: 'bg-red-600',
    pill: 'border-red-300 bg-red-50 text-red-900',
    card: 'border-l-red-600 bg-red-50',
  },
  ORANGE: {
    label: 'Orange',
    dot: 'bg-orange-500',
    pill: 'border-orange-300 bg-orange-50 text-orange-900',
    card: 'border-l-orange-500 bg-orange-50',
  },
  YELLOW: {
    label: 'Gelb',
    dot: 'bg-yellow-500',
    pill: 'border-yellow-300 bg-yellow-50 text-yellow-900',
    card: 'border-l-yellow-500 bg-yellow-50',
  },
  GREEN: {
    label: 'Grün',
    dot: 'bg-green-600',
    pill: 'border-green-300 bg-green-50 text-green-900',
    card: 'border-l-green-600 bg-green-50',
  },
  TEAL: {
    label: 'Türkis',
    dot: 'bg-teal-600',
    pill: 'border-teal-300 bg-teal-50 text-teal-900',
    card: 'border-l-teal-600 bg-teal-50',
  },
  BLUE: {
    label: 'Blau',
    dot: 'bg-blue-600',
    pill: 'border-blue-300 bg-blue-50 text-blue-900',
    card: 'border-l-blue-600 bg-blue-50',
  },
  PURPLE: {
    label: 'Lila',
    dot: 'bg-purple-600',
    pill: 'border-purple-300 bg-purple-50 text-purple-900',
    card: 'border-l-purple-600 bg-purple-50',
  },
  GRAY: {
    label: 'Grau',
    dot: 'bg-slate-500',
    pill: 'border-slate-300 bg-slate-50 text-slate-900',
    card: 'border-l-slate-500 bg-white',
  },
};
