import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PwaService } from '../../services/pwa.service';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';

@Component({
  selector: 'app-install-modal',
  standalone: true,
  imports: [CommonModule, ModalLayoutComponent],
  templateUrl: './install-modal.component.html',
  styleUrls: ['./install-modal.component.css']
})
export class InstallModalComponent {
  @Input() isOpen: boolean = false;

  constructor(private pwaService: PwaService) {}

  onInstall() {
    this.pwaService.dismissInstallPrompt();
    this.pwaService.installPwa();
  }

  onCancel() {
    this.pwaService.dismissInstallPrompt();
  }
}
