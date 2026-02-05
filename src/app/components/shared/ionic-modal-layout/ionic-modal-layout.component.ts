import { Component, input, output, inject } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { ModalService } from '../../../services/modal.service';

@Component({
  selector: 'app-ionic-modal-layout',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './ionic-modal-layout.component.html',
  styleUrls: ['./ionic-modal-layout.component.css']
})
export class IonicModalLayoutComponent {
  private modal = inject(ModalService);
  private document = inject(DOCUMENT);

  title = input.required<string>();
  icon = input<string>('');
  maxWidth = input<string>('max-w-md');
  showFooter = input<boolean>(true);
  showSaveButton = input<boolean>(true);
  contentPaddingTop = input<string>('pt-6');
  darkModeOverride = input<boolean | null>(null);

  saveLabel = input<string>('Save');
  closeLabel = input<string>('Close');
  isLoading = input<boolean>(false);
  isSaveDisabled = input<boolean>(false);
  isCloseDisabled = input<boolean>(false);
  theme = input<'blue' | 'orange' | 'green' | 'purple' | 'amber' | 'emerald' | 'red'>('blue');

  isOpen = input<boolean>(true);
  backdropDismiss = input<boolean>(false);
  keyboardClose = input<boolean>(false);
  presentingElement = input<HTMLElement | null>(null);

  save = output<void>();
  close = output<void>();

  get saveButtonClass(): string {
    const themes: { [key: string]: string } = {
      blue: 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800',
      orange: 'bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600',
      green: 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700',
      purple: 'bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700',
      amber: 'bg-gradient-to-r from-amber-600 to-yellow-500 hover:from-amber-700 hover:to-yellow-600',
      emerald: 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700',
      red: 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800'
    };
    return themes[this.theme()] || themes['blue'];
  }

  get isDarkMode(): boolean {
    const override = this.darkModeOverride();
    if (override !== null) return override;
    return this.document.documentElement.classList.contains('dark');
  }

  get modalPresentingElement(): HTMLElement | null {
    return this.presentingElement() ?? this.document.querySelector('ion-app') ?? this.document.body ?? null;
  }

  getZIndex(): string {
    if (this.modal.modalState().errorModal && this.theme() === 'orange' && this.icon() === '??') {
      return 'z-[99999]';
    }
    if (this.modal.modalState().confirmModal && this.theme() === 'blue' && this.icon() === '?') {
      return 'z-[99998]';
    }
    return 'z-[9999]';
  }

  onClose() {
    this.close.emit();
  }

  onSave() {
    this.save.emit();
  }
}
