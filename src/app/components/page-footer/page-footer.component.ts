import { Component, Input, Output, EventEmitter } from '@angular/core';
import { SafeHtml } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';

@Component({
  selector: 'app-page-footer',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './page-footer.component.html',
  styleUrls: ['./page-footer.component.css']
})
export class PageFooterComponent {
  @Input() backRoute: string = '/';
  @Input() backLabel: string = '← Înapoi';
  @Input() addLabel: string = '+ Adaugă';
  @Input() addIcon: string = '+';
  @Input() addIconSvg: SafeHtml | null = null;
  @Input() showAdd: boolean = true;
  @Input() addDisabled: boolean = false;
  @Input() isLoading: boolean = false;
  @Input() buttonColor: 'blue' | 'emerald' | 'orange' | 'purple' | 'amber' | 'red' = 'blue';

  @Output() add = new EventEmitter<void>();

  constructor(private router: Router) {}

  onAdd(): void {
    this.add.emit();
  }

  onBack(): void {
    // Preserve drawer state when navigating back to landing
    if (this.backRoute === '/') {
      this.router.navigate([this.backRoute], { queryParams: { drawer: 'open' } });
    } else {
      this.router.navigate([this.backRoute]);
    }
  }

  get addButtonClass(): string {
    const colorMap: { [key: string]: string } = {
      blue: 'bg-[#3A7BD5] hover:shadow-md text-white',
      emerald: 'bg-emerald-500 hover:shadow-md text-white',
      orange: 'bg-orange-500 hover:shadow-md text-white',
      purple: 'bg-violet-600 hover:shadow-md text-white',
      amber: 'bg-amber-500 hover:shadow-md text-white',
      red: 'bg-red-600 hover:shadow-md text-white'
    };
    return colorMap[this.buttonColor] || colorMap['blue'];
  }
}
