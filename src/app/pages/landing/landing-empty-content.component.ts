import { Component, EventEmitter, Output } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-landing-empty-content',
  standalone: true,
  imports: [RouterModule, TranslatePipe],
  templateUrl: './landing-empty-content.component.html'
})
export class LandingEmptyContentComponent {
  @Output() addChild = new EventEmitter<void>();

  onAddChild(): void {
    this.addChild.emit();
  }
}
