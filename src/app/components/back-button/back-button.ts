import { Component, Input, inject, signal, HostListener, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-back-button',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './back-button.html',
  styleUrls: ['./back-button.css']
})
export class BackButton implements OnDestroy {
  @Input() backRoute: string | null = null;
  visible = signal(false);
  bottomOffset = signal(18); // px from bottom
  private router = inject(Router);
  private popstateListener: (() => void) | null = null;
  private resizeListener: (() => void) | null = null;
  private domContentLoadedListener: (() => void) | null = null;
  private mutationObserver: MutationObserver | null = null;

  constructor() {
    this.updateVisibility();
    this.updatePosition();
    
    this.popstateListener = () => this.updateVisibility();
    window.addEventListener('popstate', this.popstateListener);
    
    this.resizeListener = () => this.handleResize();
    window.addEventListener('resize', this.resizeListener);
    
    this.domContentLoadedListener = () => this.updatePosition();
    window.addEventListener('DOMContentLoaded', this.domContentLoadedListener);
    
    this.ensureMutationObserver();
  }

  ngOnDestroy() {
    if (this.popstateListener) {
      window.removeEventListener('popstate', this.popstateListener);
    }
    if (this.resizeListener) {
      window.removeEventListener('resize', this.resizeListener);
    }
    if (this.domContentLoadedListener) {
      window.removeEventListener('DOMContentLoaded', this.domContentLoadedListener);
    }
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
    }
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
      this.mutationObserver = new MutationObserver(() => this.updatePosition());
      this.mutationObserver.observe(document.body, { childList: true, subtree: true });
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
