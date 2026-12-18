import { DOCUMENT, Service, computed, effect, inject, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

/** The localStorage key; the script in index.html reads the same key before the first paint. */
export const THEME_STORAGE_KEY = 'theme';

/**
 * Light or dark design. Follows the system setting until the user picks one with `toggle()`;
 * the pick is kept in localStorage. Shows the theme by the class `dark` on <html>, which switches
 * the color tokens in styles.css.
 */
@Service()
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly window = this.document.defaultView;
  // Optional chaining: jsdom (the test environment) has no matchMedia.
  private readonly systemQuery = this.window?.matchMedia?.('(prefers-color-scheme: dark)');

  private readonly chosen = signal<Theme | null>(this.readChoice());
  private readonly system = signal<Theme>(this.systemQuery?.matches ? 'dark' : 'light');

  /** The theme in use: the user's pick, otherwise the system's. */
  readonly theme = computed(() => this.chosen() ?? this.system());

  constructor() {
    // The service lives as long as the app, so the listener is never removed.
    this.systemQuery?.addEventListener('change', (event) =>
      this.system.set(event.matches ? 'dark' : 'light'),
    );
    effect(() => {
      this.document.documentElement.classList.toggle('dark', this.theme() === 'dark');
    });
  }

  /** Switches to the other theme and remembers the choice. */
  toggle(): void {
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.chosen.set(next);
    this.window?.localStorage.setItem(THEME_STORAGE_KEY, next);
  }

  private readChoice(): Theme | null {
    const stored = this.window?.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : null;
  }
}
