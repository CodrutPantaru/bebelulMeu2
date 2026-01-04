import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PwaService } from '../../services/pwa.service';

@Component({
  selector: 'app-install-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './install-modal.component.html',
  styleUrls: ['./install-modal.component.css']
})
export class InstallModalComponent {
  @Input() isOpen: boolean = false;

  constructor(private pwaService: PwaService) {}

  onInstall() {
    this.pwaService.installPwa();
    this.pwaService.showInstallModal.set(false);
  }

  onCancel() {
    this.pwaService.showInstallModal.set(false);
  }
}
