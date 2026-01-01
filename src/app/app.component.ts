import { Component, signal, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Header } from "./components/header/header";
import { ModalService } from './services/modal.service';
import { StorageService } from './services/storage.service';
import { GoogleDriveService } from './services/google-drive.service';
import { Child } from './models/child.model';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class AppComponent {
  protected readonly title = signal('bebelulMeu2');
  modal = inject(ModalService);
  storage = inject(StorageService);
  googleDrive = inject(GoogleDriveService);

  newName = '';
  newBirthDate = '';

  addChild() {
    if (this.newName && this.newBirthDate) {
      const child: Child = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2),
        name: this.newName,
        birthDate: this.newBirthDate,
        createdAt: new Date().toISOString()
      };
      this.storage.addChild(child);
      this.storage.setActiveChild(child.id);
      this.modal.closeAddChild();
      this.newName = '';
      this.newBirthDate = '';
    }
  }
}
