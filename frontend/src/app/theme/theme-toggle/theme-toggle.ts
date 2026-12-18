import { Component, computed, inject } from '@angular/core';
import { ThemeService } from '../theme-service';

/** A button that switches between the light and the dark design. */
@Component({
  selector: 'app-theme-toggle',
  templateUrl: './theme-toggle.html',
})
export class ThemeToggle {
  private readonly themeService = inject(ThemeService);

  protected readonly dark = computed(() => this.themeService.theme() === 'dark');

  protected toggle(): void {
    this.themeService.toggle();
  }
}
