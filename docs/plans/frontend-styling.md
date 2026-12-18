# Frontend styling

## Goal

Give the board a calmer, friendlier look: muted pastel colors everywhere, a more compact settings panel that also holds "Neue Spalte", no legend, and a clear divider between a column's buttons and its tickets. Plus a few small touches that make using the board more fun (see questions).

Frontend only: no API or database change.

Mode: step by step

Branch: `feature/styling`, created from `develop` (after `feature/markdown` was merged).

## Decisions

- **Semantic palette as Tailwind theme tokens.** `styles.css` defines every color once in Tailwind 4's `@theme`, named by purpose: `canvas`, `surface`, `card`, `line`, `ink`, `accent`, `focus`, `danger…`, and per type color `type-<color>-fill/-mark/-ink`. Templates use them as normal classes (`bg-surface`, `text-ink`). The generated utilities read `var(--color-…)` at runtime, so dark mode only overrides the variables under a `.dark` class; templates stay unchanged. Hover on transparent buttons uses `hover:bg-ink/10`, which works on any background and in both modes. *Alternative:* fixed pastel shades (`bg-pastel-rose-100`) plus `dark:` variants on every element.
- **Buttons get a soft accent** instead of `bg-blue-700`: a pastel background with dark text (white text on pastel fails contrast). Red stays for delete, but muted.
- **`type-colors.ts` keeps its shape** (`dot`, `pill`, `card`), only the classes change. Every class stays written out in full.
- **Legend removed:** `type-legend/` and its spec are deleted. The type names stay visible on every card.
- **Settings panel in two columns** on wide screens (`Spalten` | `Ticket-Typen`), stacked on narrow ones. `AddColumnForm` moves from the board row into the panel (folder `settings-bar/add-column-form/`). The type rows get a compact grid layout. The "Einstellungen" button moves into the header row next to the title.
- **`SettingsBar` became `SettingsPanel`** (folder `settings-panel/`): the board page owns the open state and the button in the header; the panel only shows the content. The type load error, formerly shown by the legend, is now an alert on the board page (like the tickets error) and a short note in the panel.
- **Dark mode:** `styles.css` overrides the same tokens under `.dark` (in `@layer base`, which comes after Tailwind's theme layer) and sets `color-scheme`; `@custom-variant dark` makes `dark:` utilities follow the class (used only for `dark:prose-invert`). `ThemeService` and `ThemeToggle` live in `src/app/theme/` since they are app-wide, not board code. The service follows the system (`matchMedia`, also live changes) until the user toggles; the choice goes to `localStorage` (`theme`). A small inline script in `index.html` sets the class before the first paint, so a dark page does not flash light. The toggle is one button with a fixed label ("Dunkles Design") and `aria-pressed`. *Alternative:* a three-way choice (hell, dunkel, System); more UI for little gain.
- **Empty board text** changes from "Lege rechts die erste an" to a hint to the settings, which opens the panel.
- **Column header:** drag handle, name, ticket count and icon buttons (inline SVG pencil and trash, `aria-label` and `title`) in one row; rename form or delete question below it; then a divider (`border-b`), then the tickets.
- **Card motion:** hover lift with Tailwind (`hover:-translate-y-0.5`, off with `motion-reduce:`). Dragging keeps the plain CDK look: a tilt and a richer drag effect were tried and removed at the owner's request.

## Steps

- [x] 1. Palette: semantic `@theme` tokens in `styles.css`, pastel `type-colors.ts`, page background, soft accent for all buttons and inputs; adjust specs that check classes
- [x] 2. Settings panel: remove the legend, header row with the button, two-column layout, move `AddColumnForm` into it, compact type rows, new empty-board text; component tests
- [x] 3. Column and cards: icon buttons in the header row, divider under it, ticket count; cards lift on hover; component tests where behaviour changes
- [x] 4. Font: Nunito was tried and dropped at the owner's request; the system font stays
- [x] 5. Dark mode: dark values for all tokens under `.dark`, `@custom-variant dark`, `prose-invert` for Markdown, a toggle in the header (follows the system by default, choice kept in `localStorage`); tests for the toggle
- [ ] 6. Wrap-up: `CLAUDE.md` (layout, palette convention), full check, pull request against `develop`

## Questions and answers

1. Branch from `develop` after merging `feature/markdown`? **Yes**, done.
2. Palette via `@theme` tokens or Tailwind's built-in shades? **`@theme`** (the owner wants to learn it).
3. Light warm gray page, columns a shade darker, cards pastel-tinted? **Yes.**
4. Settings as collapsible panel or drawer? **Panel.**
5. Column buttons as text or icons? **Icons** (with German `aria-label` and `title`).
6. Extras:
   - a. Ticket count next to the column name: **yes.**
   - b. Cards lift on hover, dragged card tilts: **yes**; the tilt was removed again after trying it, the hover lift stays.
   - c. Confetti in the last column: **no.**
   - d. Friendlier font via `@fontsource`: **yes**, but after trying Nunito the owner preferred the system font; dropped.
   - e. Playful empty texts: **no**, keep them plain.
   - f. Dark mode: **yes, in this plan** (step 5).
7. Mode: **step by step.**
