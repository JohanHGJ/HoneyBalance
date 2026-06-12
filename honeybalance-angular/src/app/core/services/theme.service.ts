import { Injectable, signal, computed, inject, PLATFORM_ID, NgZone } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'hb_theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly zone = inject(NgZone);

  private _theme = signal<Theme>('dark');

  readonly theme = this._theme.asReadonly();
  readonly isDark = computed(() => this._theme() === 'dark');

  init(): void {
    if (!this.isBrowser) return;
    const saved = localStorage.getItem(STORAGE_KEY) as Theme | null;
    const systemPrefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
    const initial: Theme = saved ?? (systemPrefersDark ? 'dark' : 'light');
    this.apply(initial);
  }

  toggle(): void {
    const next: Theme = this._theme() === 'dark' ? 'light' : 'dark';
    this.apply(next);
  }

  setTheme(theme: Theme): void {
    if (this._theme() !== theme) this.apply(theme);
  }

  private apply(theme: Theme): void {
    if (this.isBrowser) {
      // Block all CSS transitions for one paint frame so the theme flips atomically
      this.zone.runOutsideAngular(() => {
        const root = document.documentElement;
        root.classList.add('no-theme-transition');
        root.setAttribute('data-theme', theme);
        localStorage.setItem(STORAGE_KEY, theme);
        // Remove the class after the browser paints the new theme values
        requestAnimationFrame(() => {
          requestAnimationFrame(() => root.classList.remove('no-theme-transition'));
        });
      });
    }
    this._theme.set(theme);
  }
}
