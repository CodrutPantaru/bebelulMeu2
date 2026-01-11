import { Component, input, output, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalService } from '../../../services/modal.service';

@Component({
  selector: 'app-modal-layout',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './modal-layout.component.html',
  styleUrls: ['./modal-layout.component.css']
})
export class ModalLayoutComponent implements OnInit, OnDestroy {
  private modal = inject(ModalService);
  
  title = input.required<string>();
  icon = input<string>('');
  maxWidth = input<string>('max-w-md');
  showFooter = input<boolean>(true);
  showSaveButton = input<boolean>(true);
  contentPaddingTop = input<string>('pt-6');
  
  saveLabel = input<string>('Salvează');
  closeLabel = input<string>('Închide');
  isLoading = input<boolean>(false);
  isSaveDisabled = input<boolean>(false);
  isCloseDisabled = input<boolean>(false);
  theme = input<'blue' | 'orange' | 'green' | 'purple' | 'amber' | 'emerald' | 'red'>('blue');
  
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

  getZIndex(): string {
    // Error modal should always be on top
    if (this.modal.modalState().errorModal && this.theme() === 'orange' && this.icon() === '⚠️') {
      return 'z-[99999]';
    }
    // Confirm modal should also be high but below error
    if (this.modal.modalState().confirmModal && this.theme() === 'blue' && this.icon() === '❓') {
      return 'z-[99998]';
    }
    // Default for all other modals
    return 'z-[9999]';
  }

  onClose() {
    this.close.emit();
  }

  onSave() {
    this.save.emit();
  }

  ngOnInit() {
    document.body.style.overflow = 'hidden';
  }

  ngOnDestroy() {
    document.body.style.overflow = '';
  }
}
