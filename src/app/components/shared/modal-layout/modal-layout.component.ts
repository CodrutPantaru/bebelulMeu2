import { Component, input, output, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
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
  private document = inject(DOCUMENT);
  private scrollY = 0;
  private touchMoveHandler?: (event: TouchEvent) => void;
  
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
    const doc = this.document;
    this.scrollY = window.scrollY || 0;

    doc.documentElement.style.overflow = 'hidden';
    doc.body.style.overflow = 'hidden';
    doc.body.style.position = 'fixed';
    doc.body.style.top = `-${this.scrollY}px`;
    doc.body.style.left = '0';
    doc.body.style.right = '0';
    doc.body.style.width = '100%';

    this.touchMoveHandler = (event: TouchEvent) => {
      const target = event.target as Element | null;
      const canScrollModalContent = !!target?.closest('[data-modal-scroll]');
      if (!canScrollModalContent) {
        event.preventDefault();
      }
    };
    doc.addEventListener('touchmove', this.touchMoveHandler, { passive: false });
    
    // Watch for dark mode changes and trigger change detection
    const observer = new MutationObserver(() => {
      // Mutation detected on document element, change detection will be triggered
    });
    
    observer.observe(this.document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });
  }

  ngOnDestroy() {
    const doc = this.document;
    if (this.touchMoveHandler) {
      doc.removeEventListener('touchmove', this.touchMoveHandler);
      this.touchMoveHandler = undefined;
    }
    doc.documentElement.style.overflow = '';
    doc.body.style.overflow = '';
    doc.body.style.position = '';
    doc.body.style.top = '';
    doc.body.style.left = '';
    doc.body.style.right = '';
    doc.body.style.width = '';
    window.scrollTo(0, this.scrollY);
  }
}
