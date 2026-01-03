import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Header } from '../header/header';

@Component({
  selector: 'app-terms',
  standalone: true,
  imports: [CommonModule, Header],
  templateUrl: './terms.component.html',
  styleUrls: ['./terms.component.css']
})
export class TermsComponent {
  private router = inject(Router);

  goBack(): void {
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}
