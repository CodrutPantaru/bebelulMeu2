import { Component, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-terms',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  templateUrl: './terms.component.html',
  styleUrls: ['./terms.component.css']
})
export class TermsComponent {
  private router = inject(Router);
  @Input() inModal: boolean = false;

  goBack(): void {
    this.router.navigate(['/login'], { replaceUrl: true });
  }

  closeWindow(): void {
    if (this.inModal) {
      // In modal context, prefer simple history back
      if (typeof window !== 'undefined' && window.history.length > 1) {
        window.history.back();
      }
      return;
    }
    try {
      if (typeof window !== 'undefined' && (window.opener || window.parent !== window)) {
        window.close();
        return;
      }
      if (typeof window !== 'undefined' && window.history.length > 1) {
        window.history.back();
        return;
      }
    } catch {}
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}
