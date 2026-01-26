import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ToolButtonsGridComponent } from '../tool-buttons-grid/tool-buttons-grid.component';
import { AuthService } from '../../../services/auth.service';
import { StorageService } from '../../../services/storage.service';
import { ModalService } from '../../../services/modal.service';
import { ToolButtonConfig } from '../tool-button/tool-button.component';

/**
 * ToolButtonsSectionComponent
 * 
 * Componentă standalone care gestionează complet secțiunea de tool buttons.
 * Landing component nu mai trebuie să știe nimic despre logica tool buttons.
 * 
 * Responsabilități:
 * - Configurare tool buttons (enable/disable)
 * - Navigare și acțiuni pentru fiecare buton
 * - Verificare PRO status pentru features premium
 * - Fără reordonare (ordinea este fixă)
 */
@Component({
  selector: 'app-tool-buttons-section',
  standalone: true,
  imports: [CommonModule, TranslatePipe, ToolButtonsGridComponent],
  template: `
    <section class="mb-6">
      <!-- Section Header -->
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-black text-slate-800 dark:text-slate-200">
          {{ 'landing.tools' | translate }}
        </h2>
        
        @if (hasDisabledButtons()) {
          <span class="text-xs text-slate-500 dark:text-slate-400">
            {{ disabledToolButtons().length }} {{ 'landing.hiddenTools' | translate }}
          </span>
        }
      </div>

      <!-- Tool Buttons Grid -->
      <app-tool-buttons-grid
        [buttons]="toolButtons()"
        [disabledButtonIds]="disabledToolButtons()"
        [gridCols]="3"
        [allowEdit]="false"
        [hasProAccess]="hasProAccess()"
        (onButtonClick)="handleToolClick($event)"
        (onDisable)="handleToolDisable($event)"
        (onRestore)="handleToolRestore($event)">
      </app-tool-buttons-grid>
    </section>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class ToolButtonsSectionComponent implements OnInit {
  private router = inject(Router);
  private auth = inject(AuthService);
  private storage = inject(StorageService);
  private modal = inject(ModalService);

  // Tool buttons configuration
  toolButtons = signal<ToolButtonConfig[]>([]);
  disabledToolButtons = signal<string[]>([]);

  // Computed
  hasDisabledButtons = computed(() => this.disabledToolButtons().length > 0);
  hasProAccess = computed(() => this.auth.hasProAccess());
  activeChild = computed(() => this.storage.activeChildId());

  ngOnInit(): void {
    this.initializeToolButtons();
  }

  /**
   * Inițializează configurația default pentru tool buttons
   */
  private initializeToolButtons(): void {
    const defaultButtons: ToolButtonConfig[] = [
      {
        id: 'vaccines',
        title: 'toolButton.vaccines',
        icon: '<path d="M317.418,48.457c-8.281-8.281-21.703-8.281-29.984,0s-8.281,21.703,0,29.984l9.141,9.125L137.559,246.582 c-18.766,18.734-28.156,43.391-28.156,67.922c0,14.141,3.141,28.344,9.375,41.391l-27.719,27.719 c-2.594,2.578-4.625,5.531-6.047,8.734c-1.391,3.172-2.219,6.609-2.219,10.172c0,2.5,0.406,5.094,1.359,7.578 c0.813,2.172,2.094,4.266,3.719,6.125l-87.875,87.844H31.73l72-71.984c1.844,1.609,3.938,2.891,6.109,3.703 c2.5,0.953,5.094,1.359,7.563,1.359c3.594,0,7-0.828,10.203-2.219c3.188-1.422,6.125-3.453,8.734-6.047l27.719-27.703 c13.031,6.234,27.234,9.391,41.375,9.391c24.547,0,49.203-9.422,67.922-28.156l159.016-159.031l9.125,9.125 c8.281,8.281,21.703,8.281,29.984,0s8.281-21.719,0-29.969L317.418,48.457z M120.449,413.02c-0.656,0.656-1.375,1.125-1.953,1.375 c-0.219,0.109-0.422,0.141-0.594,0.203l-12.547-12.578c0.047-0.141,0.094-0.359,0.188-0.578c0.25-0.578,0.703-1.297,1.375-1.938 l24.172-24.188c2,2.453,4.125,4.813,6.391,7.063v0.031c0.125,0.094,0.25,0.203,0.359,0.344l0.063,0.031 c2.156,2.141,4.391,4.172,6.719,6.063L120.449,413.02z M257.496,366.52c-14.422,14.391-33.172,21.547-52.063,21.578 c-18.859-0.031-37.609-7.156-52.016-21.531c-7.203-7.188-12.594-15.484-16.188-24.344c-3.594-8.844-5.391-18.25-5.391-27.719 c0.031-18.875,7.188-37.641,21.578-52.063l159.016-159l104.063,104.063L257.496,366.52z"/>',
        color: 'blue',
        isPro: false,
        action: () => this.navigateTo('/vaccines')
      },
      {
        id: 'measurements',
        title: 'toolButton.measurements',
        icon: '<path d="M224,200h-8V40a8,8,0,0,0-8-8H152a8,8,0,0,0-8,8V80H96a8,8,0,0,0-8,8v40H40a8,8,0,0,0-8,8v64H24a8,8,0,0,0,0,16H224a8,8,0,0,0,0-16ZM160,48h40V200H160ZM104,96h40V200H104ZM56,144H88v56H56Z"/>',
        color: 'purple',
        isPro: false,
        action: () => this.navigateTo('/measurements')
      },
      {
        id: 'temperature',
        title: 'toolButton.temperature',
        icon: '<path d="M14,4777 C12.346,4777 11,4775.654 11,4774 C11,4772.698 11.839,4771.599 13,4771.184 L13,4769.101 L13,4769 L15,4769 L15,4769.101 L15,4771.184 C16.161,4771.599 17,4772.698 17,4774 C17,4775.654 15.654,4777 14,4777 L14,4777 Z M13,4767 L15,4767 L15,4765 L13,4765 L13,4767 Z M13,4763 L15,4763 L15,4761 L13,4761 L13,4763 Z M17,4770.023 L17,4759 L11,4759 L11,4770.023 C9.792,4770.935 9,4772.37 9,4774 C9,4776.761 11.239,4779 14,4779 C16.761,4779 19,4776.761 19,4774 C19,4772.37 18.208,4770.935 17,4770.023 L17,4770.023 Z"/>',
        color: 'red',
        isPro: false,
        action: () => this.navigateTo('/temperature')
      },
      {
        id: 'feeding',
        title: 'toolButton.feeding',
        icon: '<path d="M50.74,9l-2.41,2.41c-2.8-1.59-5.95-1.71-8.13-.22l-.07-.07a3,3,0,0,0-4.24,0,3,3,0,0,0-.76,1.32,3,3,0,0,0-2.78.8L9,36.6a3,3,0,0,0,0,4.24L23.16,55h0a3,3,0,0,0,4.24,0L50.74,31.65A3,3,0,0,0,51.21,28a2.86,2.86,0,0,0,.94-.64,3,3,0,0,0,.54-3.47c1.6-2.18,1.5-5.4-.12-8.26L55,13.26A3,3,0,0,0,50.74,9Zm-1.42,5.66c2.39,2.39,3.18,5.6,2,7.67l-9.7-9.7C43.72,11.5,46.93,12.29,49.32,14.68Zm-12-2.13a1,1,0,0,1,1.42,0l12,12a1,1,0,0,1,0,1.41,1,1,0,0,1-1.42,0l-12-12a1,1,0,0,1,0-1.42ZM26,53.57a1,1,0,0,1-1.41,0h0L10.43,39.42a1,1,0,0,1,0-1.41l17-17L43,36.6,41.55,38l-5.66-5.66a1,1,0,0,0-1.41,1.42l5.65,5.65L37.3,42.25l-3.53-3.53a1,1,0,0,0-1.42,0,1,1,0,0,0,0,1.41l3.54,3.54L33.06,46.5L27.4,40.84A1,1,0,0,0,26,42.25l5.66,5.66-2.83,2.83L25.28,47.2a1,1,0,0,0-1.41,0,1,1,0,0,0,0,1.42l3.53,3.53ZM49.32,30.23l-5,4.95L28.82,19.63l5-4.95a1,1,0,0,1,1.41,0l.71.7,12,12,1.41,1.42A1,1,0,0,1,49.32,30.23Zm4.25-18.38L51.45,14,50,12.55l2.12-2.12a1,1,0,0,1,1.42,1.42Z"/>',
        color: 'emerald',
        isPro: true,
        action: () => this.navigateTo('/feeding')
      },
      {
        id: 'diversificare',
        title: 'toolButton.diversification',
        icon: '<path d="M283.356,252.949l-27.357-20.07l-27.352-20.071c-10.318-7.574-29.321-15.282-49.585-7.073 c-17.292,7.113-31.157,15.415-42.412,24.332l55.71,40.889c4.949,3.627,6.018,10.58,2.384,15.529 c-3.633,4.95-10.586,6.018-15.536,2.385l-59.136-43.394c-25.274,27.732-31.725,58.021-39.586,76.282 c-3.233,7.514-7.013,18.461-10.92,30.87l33.956,24.92c4.95,3.633,6.018,10.593,2.385,15.542 c-3.627,4.942-10.586,6.011-15.536,2.384l-27.605-20.258c-8.395,29.014-16.317,60.004-19.703,74.605 c-7.861,33.823,3.82,46.647,14.006,54.121c10.193,7.48,25.915,14.774,55.83-2.866c22.408-13.218,87.896-54.254,110.946-74.104 c1.95-1.683,4.114-3.407,6.418-5.19l-56.605-41.538c-4.943-3.633-6.011-10.593-2.384-15.542c3.633-4.943,10.586-6.011,15.536-2.385 l61.707,45.291c23.698-19.443,51.288-49.371,56.445-109.476C306.719,276.339,293.668,260.523,283.356,252.949z"/><path d="M451.207,132.699c-39.447-0.08-115.955,55.824-140.975,72.755c-21.954,20.024-27.665,6.859-16.238-4.822 c15.796-16.143,29.716-36.902,93.153-70.357c31.826-16.778,42.318-24.426,32.293-35.012c-10.032-10.586-37.596,2.732-30.396-6.172 c7.194-8.916,18.014-41.624,7.728-49.178c-10.28-7.547-38.238,12.583-44.576,22.127c-6.345,9.544-1.91-20.751-15.014-27.143 c-13.098-6.399-17.252,5.917-23.724,41.303c-12.884,70.544-28.512,90.054-39.172,109.971c-7.714,14.4-21.987,12.89-9.471-14.053 c8.657-28.941,39.033-118.687,27.124-156.304c-11.902-37.61-46.994,0.808-38.719,22.916c-25.193-23.95-33.656,16.297-12.296,59.07 c5.183,10.386,15.341,53.646-9.725,101.274l31.705,23.262l31.706,23.27c37.91-38.198,82.232-41.484,93.687-39.654 c47.201,7.541,83.067-12.583,52.664-29.441C464.532,177.769,490.653,132.779,451.207,132.699z"/>',
        color: 'amber',
        isPro: true,
        action: () => this.navigateTo('/diversificare')
      },
      {
        id: 'teething',
        title: 'toolButton.teething',
        icon: '<path d="M9.19807 4.45825C8.55418 4.22291 7.94427 4 7 4C5 4 4 6 4 8.5C4 10.0985 4.40885 11.0838 4.83441 12.1093C5.0744 12.6877 5.31971 13.2788 5.5 14C5.649 14.596 5.7092 15.4584 5.77321 16.3755C5.92401 18.536 6.096 21 7.5 21C8.39898 21 8.79286 19.5857 9.22652 18.0286C9.75765 16.1214 10.3485 14 12 14C13.6515 14 14.2423 16.1214 14.7735 18.0286C15.2071 19.5857 15.601 21 16.5 21C17.904 21 18.076 18.536 18.2268 16.3755C18.2908 15.4584 18.351 14.596 18.5 14C18.6803 13.2788 18.9256 12.6877 19.1656 12.1093C19.5912 11.0838 20 10.0985 20 8.5C20 6 19 4 17 4C16.0557 4 15.4458 4.22291 14.8019 4.45825C14.082 4.72136 13.3197 5 12 5C10.6803 5 9.91796 4.72136 9.19807 4.45825Z"/>',
        color: 'teal',
        isPro: true,
        action: () => this.navigateTo('/teething')
      },
      {
        id: 'sleep',
        title: 'toolButton.sleep',
        icon: '<g id="sleep"><circle cx="59" cy="48" r="1"/><circle cx="9" cy="7" r="1"/><path d="M6.7,15.4561a1,1,0,0,0-1.4141,0l-.7668.7669-.7669-.7669a1,1,0,1,0-1.414,1.414l.7669.7671-.7669.7671a1,1,0,1,0,1.414,1.4141l.7669-.767.7668.767A1,1,0,1,0,6.7,18.4043l-.767-.7671L6.7,16.87A1,1,0,0,0,6.7,15.4561Z"/><path d="M17,10a3,3,0,1,0-3-3A3.0033,3.0033,0,0,0,17,10Zm0-4a1,1,0,1,1-1,1A1.0013,1.0013,0,0,1,17,6Z"/><path d="M32,11A24,24,0,1,0,56,35,24.0275,24.0275,0,0,0,32,11Zm0,46A22,22,0,1,1,54,35,22.0248,22.0248,0,0,1,32,57Z"/><path d="M28.0449,28.43a1,1,0,0,0,.9029.57H33a1,1,0,0,0,0-2H31.0454l2.7315-3.3706A1,1,0,0,0,33,22H29a1,1,0,0,0,0,2h1.9023l-2.7314,3.3706A1,1,0,0,0,28.0449,28.43Z"/><path d="M41,21H39.0454l2.7315-3.3706A1,1,0,0,0,41,16H37a1,1,0,0,0,0,2h1.9023l-2.7314,3.3706A1,1,0,0,0,36.9478,23H41a1,1,0,0,0,0-2Z"/><path d="M46.0449,13.43a1,1,0,0,0,.9029.57H51a1,1,0,0,0,0-2H49.0454l2.7315-3.3706A1,1,0,0,0,51,7H47a1,1,0,0,0,0,2h1.9023l-2.7314,3.3706A1,1,0,0,0,46.0449,13.43Z"/><path d="M27.9556,36.6094a1,1,0,0,0-1.9112-.5889,1.1075,1.1075,0,0,1-2.1015.042,1,1,0,0,0-1.8858.667,3.1076,3.1076,0,0,0,5.8985-.12Z"/><path d="M41.2944,35.3594a.9974.9974,0,0,0-1.25.6611,1.1075,1.1075,0,0,1-2.1015.042,1,1,0,1,0-1.8858.667,3.1076,3.1076,0,0,0,5.8985-.12A1,1,0,0,0,41.2944,35.3594Z"/><path d="M32,45c-2.89,0-6,.939-6,3s3.11,3,6,3,6-.939,6-3S34.89,45,32,45Z"/></g>',
        color: 'yellow',
        isPro: false,
        action: () => this.navigateTo('/sleeping')
      },
      {
        id: 'treatments',
        title: 'toolButton.treatments',
        icon: '<path d="M48.648,15.387H35.026V1.925C35.026,0.862,34.159,0,33.083,0H17.512c-1.074,0-1.941,0.862-1.941,1.925v13.461H1.948 C0.873,15.387,0,16.245,0,17.307v15.385c0,1.062,0.873,1.916,1.947,1.916h13.623v13.463c0,1.06,0.867,1.923,1.941,1.923h15.571 c1.075,0,1.941-0.863,1.941-1.923V34.608h13.622c1.075,0,1.948-0.854,1.948-1.916V17.307C50.596,16.245,49.723,15.387,48.648,15.387 z"/>',
        color: 'rose',
        isPro: true,
        action: () => this.navigateTo('/treatments')
      },
      {
        id: 'development',
        title: 'toolButton.development',
        icon: '<path d="M248,124a56.11,56.11,0,0,0-32-50.61V72a48,48,0,0,0-88-26.49A48,48,0,0,0,40,72v1.39a56,56,0,0,0,0,101.2V176a48,48,0,0,0,88,26.49A48,48,0,0,0,216,176v-1.41A56.09,56.09,0,0,0,248,124ZM88,200a32,32,0,0,1-31.81-28.56A55.87,55.87,0,0,0,64,180h8a8,8,0,0,0,0-16H64A40,40,0,0,1,50.67,86.27,8,8,0,0,0,56,78.73V72a32,32,0,0,1,64,0v68.26A47.8,47.8,0,0,0,88,128a8,8,0,0,0,0,16,32,32,0,0,1,0,64Zm104-44h-8a8,8,0,0,0,0,16h8a55.87,55.87,0,0,0,7.81-8.56A32,32,0,0,1,168,200a32,32,0,0,1,0-64,8,8,0,0,0,0-16,47.8,47.8,0,0,0-32,12.26V72a32,32,0,0,1,64,0v6.73a8,8,0,0,0,5.33,7.54A40,40,0,0,1,192,164Z"/>',
        color: 'pink',
        isPro: true,
        action: () => this.navigateTo('/development')
      },
      {
        id: 'reports',
        title: 'toolButton.reports',
        icon: '<path d="M240,104h-8.34L208,32.37a8,8,0,0,0-15.24,1.26L169.76,104H152V48a8,8,0,0,0-16,0v56H112V32a8,8,0,0,0-16,0V104H78.24L63.24,33.63a8,8,0,0,0-15.24-1.26L24.34,104H16a8,8,0,0,0,0,16h6.86l-8.06,88.62A16,16,0,0,0,30.72,216h194.56a16,16,0,0,0,15.92-18.4l-8.06-88.62H240a8,8,0,0,0,0-16ZM82.35,136H173.65l4.8,56H77.55ZM73.52,104H182.48l11.52,32H62Z"/>',
        color: 'slate',
        isPro: true,
        action: () => this.navigateTo('/reports')
      },
      {
        id: 'diapers',
        title: 'toolButton.diaperHistory',
        icon: '<path d="M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Z"/><path d="M220,180c0,8-6,12-12,12H180c-6,0-12-4-12-12v-4c0-4,2-8,6-10l12-6c2-1,4-1,6,0l12,6c4,2,6,6,6,10v4Z" opacity="0.9"/><ellipse cx="196" cy="170" rx="18" ry="8" opacity="0.7"/>',
        color: 'emerald',
        isPro: false,
        action: () => this.navigateTo('/diaper-history')
      }
    ];

    this.toolButtons.set(defaultButtons);
  }

  /**
   * Handler pentru click pe tool button
   */
  handleToolClick(button: ToolButtonConfig): void {
    // Verifică PRO status pentru features premium
    if (button.isPro && !this.hasProAccess()) {
      this.modal.openProGuestModal();
      return;
    }

    // Verifică dacă există copil activ
    if (!this.activeChild()) {
      // Poate afișa un mesaj sau modal
      return;
    }

    // Execută acțiunea butonului
    if (button.action) {
      button.action();
    }
  }

  /**
   * Handler pentru disable tool button
   */
  handleToolDisable(buttonId: string): void {
    this.disabledToolButtons.update(ids => [...ids, buttonId]);
  }

  /**
   * Handler pentru restore tool button
   */
  handleToolRestore(buttonId: string): void {
    this.disabledToolButtons.update(ids => ids.filter(id => id !== buttonId));
  }

  // ==============================================
  // Navigation
  // ==============================================

  /**
   * Navighează către o rută specificată
   */
  private navigateTo(route: string): void {
    this.router.navigate([route]);
  }
}
