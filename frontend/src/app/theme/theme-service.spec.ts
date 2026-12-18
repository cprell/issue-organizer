import { TestBed } from '@angular/core/testing';
import { THEME_STORAGE_KEY, ThemeService } from './theme-service';

describe('ThemeService', () => {
  const html = document.documentElement;
  let systemDark: boolean;
  let systemListener: ((event: { matches: boolean }) => void) | undefined;

  beforeEach(() => {
    localStorage.clear();
    html.classList.remove('dark');
    systemDark = false;
    systemListener = undefined;
    // jsdom has no matchMedia; this stand-in reports the system setting and keeps the listener.
    vi.stubGlobal('matchMedia', () => ({
      matches: systemDark,
      addEventListener: (_type: string, listener: (event: { matches: boolean }) => void) =>
        (systemListener = listener),
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    html.classList.remove('dark');
  });

  function create(): ThemeService {
    const service = TestBed.inject(ThemeService);
    TestBed.tick(); // runs the effect that sets the class
    return service;
  }

  it('follows the system setting when nothing was chosen', () => {
    systemDark = true;

    const service = create();

    expect(service.theme()).toBe('dark');
    expect(html.classList.contains('dark')).toBe(true);
  });

  it('follows a change of the system setting', () => {
    const service = create();
    expect(service.theme()).toBe('light');

    systemListener?.({ matches: true });
    TestBed.tick();

    expect(service.theme()).toBe('dark');
    expect(html.classList.contains('dark')).toBe(true);
  });

  it('prefers the stored choice over the system setting', () => {
    systemDark = true;
    localStorage.setItem(THEME_STORAGE_KEY, 'light');

    const service = create();

    expect(service.theme()).toBe('light');
    expect(html.classList.contains('dark')).toBe(false);
  });

  it('toggles, stores the choice and then ignores the system', () => {
    const service = create();

    service.toggle();
    TestBed.tick();

    expect(service.theme()).toBe('dark');
    expect(html.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    systemListener?.({ matches: false });
    TestBed.tick();

    expect(service.theme()).toBe('dark');
  });

  it('ignores an unknown stored value', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'purple');

    expect(create().theme()).toBe('light');
  });
});
