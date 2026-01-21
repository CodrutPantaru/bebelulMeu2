import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { SafeHtml } from '@angular/platform-browser';
import { CommonModule, DOCUMENT } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-page-footer',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslatePipe],
  templateUrl: './page-footer.component.html',
  styleUrls: ['./page-footer.component.css']
})
export class PageFooterComponent {
  @Input() backRoute: string = '/';
  @Input() backLabel: string = 'common.back';
  @Input() addLabel: string = 'common.add';
  @Input() addIcon: string = '+';
  @Input() addIconSvg: SafeHtml | null = null;
  @Input() showIcon: boolean = false;
  @Input() showAdd: boolean = true;
  @Input() addDisabled: boolean = false;
  @Input() isLoading: boolean = false;
  @Input() buttonColor: 'blue' | 'emerald' | 'orange' | 'purple' | 'amber' | 'red' = 'blue';

  @Output() add = new EventEmitter<void>();

  private document = inject(DOCUMENT);

  constructor(private router: Router) {}

  onAdd(): void {
    this.add.emit();
  }

  onBack(): void {
    // Preserve drawer state when navigating back to landing
    if (this.backRoute === '/') {
      this.router.navigate([this.backRoute]);
    } else {
      this.router.navigate([this.backRoute]);
    }
  }

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  get addButtonClass(): string {
    const colorMap: { [key: string]: string } = {
      blue: 'from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-blue-500/40 hover:shadow-blue-600/50',
      emerald: 'from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 shadow-emerald-500/40 hover:shadow-emerald-600/50',
      orange: 'from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 shadow-orange-500/40 hover:shadow-orange-600/50',
      purple: 'from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 shadow-purple-500/40 hover:shadow-purple-600/50',
      amber: 'from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 shadow-amber-500/40 hover:shadow-amber-600/50',
      red: 'from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 shadow-red-500/40 hover:shadow-red-600/50'
    };
    return colorMap[this.buttonColor] || colorMap['blue'];
  }
}
