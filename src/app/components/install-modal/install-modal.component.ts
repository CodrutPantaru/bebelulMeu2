import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { PwaService } from '../../services/pwa.service';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';
@Component({
  selector: 'app-install-modal',
  standalone: true,
  imports: [CommonModule, TranslateModule, ModalLayoutComponent],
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
