import { TypeColor } from '../data/ticket-type';

/** How one palette color looks in the UI. */
export interface TypeColorStyle {
  /** German name for the color dropdown. */
  label: string;
  /** The small dot in a type label. Decorative: the type name is always written next to it. */
  dot: string;
  /** Border, background and text of a type label. Text on the light tint passes WCAG AA. */
  pill: string;
  /** Left border and tint of a ticket card; the card text stays `ink`. */
  card: string;
}

// The colors are theme tokens in styles.css (`--color-type-<color>-fill/-mark/-ink`).
// Tailwind finds classes by scanning the source, so every class is written out in full here
// instead of being built from the color name.
export const TYPE_COLOR_STYLES: Record<TypeColor, TypeColorStyle> = {
  RED: {
    label: 'Rot',
    dot: 'bg-type-red-mark',
    pill: 'border-type-red-mark bg-type-red-fill text-type-red-ink',
    card: 'border-l-type-red-mark bg-type-red-fill',
  },
  ORANGE: {
    label: 'Orange',
    dot: 'bg-type-orange-mark',
    pill: 'border-type-orange-mark bg-type-orange-fill text-type-orange-ink',
    card: 'border-l-type-orange-mark bg-type-orange-fill',
  },
  YELLOW: {
    label: 'Gelb',
    dot: 'bg-type-yellow-mark',
    pill: 'border-type-yellow-mark bg-type-yellow-fill text-type-yellow-ink',
    card: 'border-l-type-yellow-mark bg-type-yellow-fill',
  },
  GREEN: {
    label: 'Grün',
    dot: 'bg-type-green-mark',
    pill: 'border-type-green-mark bg-type-green-fill text-type-green-ink',
    card: 'border-l-type-green-mark bg-type-green-fill',
  },
  TEAL: {
    label: 'Türkis',
    dot: 'bg-type-teal-mark',
    pill: 'border-type-teal-mark bg-type-teal-fill text-type-teal-ink',
    card: 'border-l-type-teal-mark bg-type-teal-fill',
  },
  BLUE: {
    label: 'Blau',
    dot: 'bg-type-blue-mark',
    pill: 'border-type-blue-mark bg-type-blue-fill text-type-blue-ink',
    card: 'border-l-type-blue-mark bg-type-blue-fill',
  },
  PURPLE: {
    label: 'Lila',
    dot: 'bg-type-purple-mark',
    pill: 'border-type-purple-mark bg-type-purple-fill text-type-purple-ink',
    card: 'border-l-type-purple-mark bg-type-purple-fill',
  },
  GRAY: {
    label: 'Grau',
    dot: 'bg-type-gray-mark',
    pill: 'border-type-gray-mark bg-type-gray-fill text-type-gray-ink',
    card: 'border-l-type-gray-mark bg-type-gray-fill',
  },
};
