import { Component, Input, inject, signal, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-back-button',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './back-button.html',
  styleUrls: ['./back-button.css']
})
export class BackButton {
  @Input() backRoute: string | null = null;
  visible = signal(false);
  bottomOffset = signal(18); // px from bottom
  private router = inject(Router);

  constructor() {
    this.updateVisibility();
    this.updatePosition();
    window.addEventListener('popstate', () => this.updateVisibility());
    window.addEventListener('resize', () => this.handleResize());
    // Recalculate after DOM content loaded (footer might be rendered later)
    window.addEventListener('DOMContentLoaded', () => this.updatePosition());
    this.ensureMutationObserver();
  }

  private handleResize() {
    this.updateVisibility();
    this.updatePosition();
  }

  private updateVisibility() {
    const isMobile = window.matchMedia('(max-width: 640px)').matches;
    // Show on mobile; if you want stricter rules, we can require history or a provided backRoute
    this.visible.set(isMobile);
  }

  private updatePosition() {
    try {
      const footer = document.querySelector('footer') || document.querySelector('.app-footer') || document.querySelector('.site-footer');
      const safeAreaInset = 0; // could be expanded to read CSS env if needed
      const gap = 12;
      if (footer) {
        const rect = footer.getBoundingClientRect();
        // distance from viewport bottom to footer top
        const distanceFromBottom = Math.max(0, window.innerHeight - rect.top);
        const offset = Math.round(distanceFromBottom + gap + safeAreaInset);
        this.bottomOffset.set(offset);
      } else {
        this.bottomOffset.set(18 + safeAreaInset);
      }
    } catch (e) {
      this.bottomOffset.set(18);
    }
  }

  // Optional: observe DOM changes to recalc when footer appears/changes size
  private ensureMutationObserver() {
    try {
      const observer = new MutationObserver(() => this.updatePosition());
      observer.observe(document.body, { childList: true, subtree: true });
    } catch (e) {
      // ignore
    }
  }

  goBack() {
    if (this.backRoute) {
      this.router.navigateByUrl(this.backRoute);
      return;
    }
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    this.router.navigateByUrl('/');
  }
}
