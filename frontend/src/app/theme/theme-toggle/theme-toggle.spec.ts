import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Theme, ThemeService } from '../theme-service';
import { ThemeToggle } from './theme-toggle';

describe('ThemeToggle', () => {
  let fixture: ComponentFixture<ThemeToggle>;
  // A stand-in for ThemeService: the button is tested without the document and localStorage.
  const theme = signal<Theme>('light');
  const toggle = vi.fn(() => theme.update((current) => (current === 'dark' ? 'light' : 'dark')));

  beforeEach(async () => {
    theme.set('light');
    toggle.mockClear();
    TestBed.configureTestingModule({
      providers: [{ provide: ThemeService, useValue: { theme, toggle } }],
    });
    fixture = TestBed.createComponent(ThemeToggle);
    await fixture.whenStable();
  });

  function button(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button');
  }

  it('is a toggle button named "Dunkles Design"', () => {
    expect(button().getAttribute('aria-label')).toBe('Dunkles Design');
    expect(button().getAttribute('aria-pressed')).toBe('false');
  });

  it('switches the theme and shows it as pressed', async () => {
    button().click();
    await fixture.whenStable();

    expect(toggle).toHaveBeenCalledTimes(1);
    expect(button().getAttribute('aria-pressed')).toBe('true');
  });
});
