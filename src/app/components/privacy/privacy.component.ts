import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Header } from '../header/header';

@Component({
  selector: 'app-privacy',
  standalone: true,
  imports: [CommonModule, Header],
  templateUrl: './privacy.component.html',
  styleUrls: ['./privacy.component.css']
})
export class PrivacyComponent {
  private router = inject(Router);

  goBack(): void {
    this.router.navigate(['/settings'], { replaceUrl: true });
  }
}
