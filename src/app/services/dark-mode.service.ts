import { Injectable, signal, effect, DOCUMENT, inject } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class DarkModeService {
  private document = inject(DOCUMENT);
  
  // Signal to track dark mode state
  isDarkMode = signal<boolean>(false);

  constructor() {
    // Initialize dark mode from localStorage on service creation
    this.initializeDarkMode();
    
    // Effect to apply dark mode class whenever the signal changes
    effect(() => {
      this.applyDarkMode(this.isDarkMode());
    });
  }

  /**
   * Initialize dark mode from localStorage and apply it
   */
  private initializeDarkMode(): void {
    const savedDarkMode = localStorage.getItem('darkMode');
    const isDark = savedDarkMode === 'true';
    this.isDarkMode.set(isDark);
  }

  /**
   * Apply dark mode by adding/removing the 'dark' class to html element
   */
  private applyDarkMode(isDark: boolean): void {
    if (isDark) {
      this.document.documentElement.classList.add('dark');
      localStorage.setItem('darkMode', 'true');
    } else {
      this.document.documentElement.classList.remove('dark');
      localStorage.removeItem('darkMode');
    }
  }

  /**
   * Toggle dark mode and persist the preference
   */
  toggleDarkMode(): void {
    this.isDarkMode.update(current => !current);
  }

  /**
   * Get current dark mode state
   */
  getDarkMode(): boolean {
    return this.isDarkMode();
  }

  /**
   * Set dark mode explicitly
   */
  setDarkMode(isDark: boolean): void {
    this.isDarkMode.set(isDark);
  }
}
