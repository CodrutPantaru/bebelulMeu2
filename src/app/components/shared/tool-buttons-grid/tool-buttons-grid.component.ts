import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { ToolButtonComponent, ToolButtonConfig } from '../tool-button/tool-button.component';

@Component({
  selector: 'app-tool-buttons-grid',
  standalone: true,
  imports: [CommonModule, TranslatePipe, ToolButtonComponent],
  template: `
    <div class="space-y-6">
      <!-- Active buttons grid -->
      @if (activeButtons().length > 0) {
        <div
          class="grid gap-4"
          [class.grid-cols-2]="gridCols() === 2"
          [class.grid-cols-3]="gridCols() === 3"
          [class.grid-cols-4]="gridCols() === 4">
          @for (button of activeButtons(); track button.id) {
            <app-tool-button
              [config]="button"
              [hasProAccess]="hasProAccess()"
              (buttonClick)="handleButtonClick(button)">
            </app-tool-button>
          }
        </div>
      } @else {
        <div class="text-center py-12 px-4">
          <div class="text-6xl mb-4">🔧</div>
          <p class="text-slate-600 dark:text-slate-400 text-sm">
            {{ 'landing.noToolButtons' | translate }}
          </p>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class ToolButtonsGridComponent {
  buttons = input.required<ToolButtonConfig[]>();
  disabledButtonIds = input<string[]>([]);
  gridCols = input<2 | 3 | 4>(3);
  allowEdit = input<boolean>(false);
  hasProAccess = input<boolean>(false);
  
  onButtonClick = output<ToolButtonConfig>();
  onDisable = output<string>();
  onRestore = output<string>();

  activeButtons = computed(() => {
    const disabled = this.disabledButtonIds();
    return this.buttons().filter(b => !disabled.includes(b.id));
  });

  disabledButtons = computed(() => {
    const disabled = this.disabledButtonIds();
    return this.buttons().filter(b => disabled.includes(b.id));
  });

  handleButtonClick(button: ToolButtonConfig): void {
    this.onButtonClick.emit(button);
  }
}
