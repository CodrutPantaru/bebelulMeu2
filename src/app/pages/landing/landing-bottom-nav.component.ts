import { NgClass, NgIf } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-landing-bottom-nav',
  standalone: true,
  imports: [NgClass, NgIf, RouterModule, TranslatePipe],
  templateUrl: './landing-bottom-nav.component.html'
})
export class LandingBottomNavComponent {
  @Input() isDarkMode = false;
  @Input() medsExpiringSoon = false;
  @Input() diapersLowSoon = false;
  @Input() formulaLowSoon = false;

  @Output() medsClick = new EventEmitter<Event>();
  @Output() diapersClick = new EventEmitter<Event>();

  onMedsClick(event: Event): void {
    this.medsClick.emit(event);
  }

  onDiapersClick(event: Event): void {
    this.diapersClick.emit(event);
  }
}
