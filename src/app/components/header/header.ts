import { CommonModule } from '@angular/common';
import { Component, inject, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GoogleDriveService } from '../../services/google-drive.service';
import { StorageService } from '../../services/storage.service';
import { ModalService } from '../../services/modal.service';
import { PwaService } from '../../services/pwa.service';
import { Child } from '../../models/child.model';
import { MeasurementService } from '../../services/measurement.service';
import { Measurement } from '../../models/measurement.model';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  storage = inject(StorageService);
  googleDrive = inject(GoogleDriveService);
  measurementService = inject(MeasurementService);
  modal = inject(ModalService);
  pwa = inject(PwaService);
  private router = inject(Router);

  isLoading = false;
  feedback = { message: '', type: '', visible: false };

  constructor() {
    // Monitor login status and fetch children after login
    effect(() => {
      if (this.googleDrive.isLoggedIn()) {
        this.loadChildrenFromDrive();
      }
    });
  }

  async loadChildrenFromDrive() {
    try {
      const data = await this.googleDrive.loadFromDrive();
      if (data && data.children && data.children.length > 0) {
        // Get AppComponent instance through a shared service approach
        // We'll use a simpler approach - emit event or use service
        // For now, store in a service signal
        const event = new CustomEvent('driveChildrenLoaded', { 
          detail: { children: data.children, measurements: data.measurements || [], vaccineDoneMap: data.vaccineDoneMap || {} } 
        });
        window.dispatchEvent(event);
      } else {
        // No children in Drive, just enable sync mode
        this.googleDrive.syncMode.set('sync');
        this.showFeedback('Conectat cu succes! Datele vor fi sincronizate automat.', 'success');
      }
    } catch (error) {
      console.error('Error loading children from Drive:', error);
      // Enable sync mode even if loading fails
      this.googleDrive.syncMode.set('sync');
    }
  }

  // Set sync mode and perform appropriate action
  async setSyncMode(mode: 'sync' | 'override') {
    this.googleDrive.syncMode.set(mode);
    
    if (mode === 'override') {
      // Fetch from Drive and override local data
      await this.fetchChildrenFromDrive();
    }
    // 'sync' mode is just set; auto-sync happens on StorageService changes
  }

  // Fetch children from Google Drive and update local storage
  async fetchChildrenFromDrive() {
    try {
      this.isLoading = true;
      const data = await this.googleDrive.loadFromDrive();
      if (data && data.children) {
        this.storage.saveChildren(data.children);
        this.measurementService.setMeasurementsFromDrive(data.measurements || []);
        if (data.vaccineDoneMap) {
          localStorage.setItem('vaccines_done_by_child', JSON.stringify(data.vaccineDoneMap));
        }
        if (data.activeChildId) {
          this.storage.setActiveChild(data.activeChildId);
        }
        this.showFeedback('Datele au fost importate cu succes! ✓', 'success');
      } else {
        this.showFeedback('Nu s-au găsit date pe Google Drive', 'warning');
      }
    } catch (error) {
      console.error('Import failed:', error);
      this.showFeedback('Eroare la import. Încercați din nou.', 'error');
    } finally {
      this.isLoading = false;
    }
  }

  // Sync current children to Google Drive
  async syncChildrenToDrive() {
    try {
      this.isLoading = true;
      const children = this.storage.children();
      const activeChildId = this.storage.activeChildId();
      const measurements = this.measurementService.getAllMeasurements()();
      const vaccineDoneMap = JSON.parse(localStorage.getItem('vaccines_done_by_child') || '{}');
      const data = {
        children: children,
        activeChildId: activeChildId,
        measurements,
        vaccineDoneMap
      };
      await this.googleDrive.syncToDrive(data);
      this.showFeedback('Datele au fost salvate în Google Drive! ✓', 'success');
    } catch (error) {
      console.error('Sync failed:', error);
      this.showFeedback('Eroare la salvare. Încercați din nou.', 'error');
    } finally {
      this.isLoading = false;
    }
  }

  private showFeedback(message: string, type: 'success' | 'error' | 'warning') {
    this.feedback = { message, type, visible: true };
    setTimeout(() => {
      this.feedback.visible = false;
    }, 4000);
  }

  navigateToMeasurements(): void {
    this.router.navigate(['/measurements']);
  }
}
