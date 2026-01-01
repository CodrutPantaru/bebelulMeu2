import { Injectable, signal, inject, effect } from '@angular/core';
import { Child } from '../models/child.model';
import { GoogleDriveService } from './google-drive.service';

export interface StorageData {
  children: Child[];
  activeChildId: string | null;
}

@Injectable({ providedIn: 'root' })
export class StorageService {
  private googleDrive = inject(GoogleDriveService);

  // Folosim semnale pentru a monitoriza copiii și copilul activ
  children = signal<Child[]>(this.loadChildren());
  activeChildId = signal<string | null>(this.loadActiveChildId());

  constructor() {
    // Auto-sync to Drive when in sync mode and data changes
    effect(() => {
      const syncMode = this.googleDrive.syncMode();
      const children = this.children();
      const activeChildId = this.activeChildId();
      
      if (syncMode === 'sync' && children.length > 0) {
        // Debounce syncing to avoid excessive API calls
        const timeout = setTimeout(() => {
          this.autoSyncToDrive();
        }, 1000);
        
        return () => clearTimeout(timeout);
      }
      return () => {};
    });
  }

  private async autoSyncToDrive() {
    try {
      const data = {
        children: this.children(),
        activeChildId: this.activeChildId()
      };
      await this.googleDrive.syncToDrive(data);
    } catch (err) {
      console.error('Auto-sync failed:', err);
    }
  }

  private loadChildren(): Child[] {
    const data = JSON.parse(localStorage.getItem('baby_app_data') || '{"children":[],"activeChildId":null}') as StorageData;
    return data.children || [];
  }

  private loadActiveChildId(): string | null {
    const data = JSON.parse(localStorage.getItem('baby_app_data') || '{"children":[],"activeChildId":null}') as StorageData;
    return data.activeChildId || null;
  }

  saveChildren(children: Child[]) {
    const data = this.getData();
    data.children = children;
    localStorage.setItem('baby_app_data', JSON.stringify(data));
    this.children.set(children);
  }

  addChild(child: Child) {
    const children = this.children();
    children.push(child);
    this.saveChildren(children);
  }

  updateChild(childId: string, child: Child) {
    const children = this.children();
    const index = children.findIndex(c => c.id === childId);
    if (index !== -1) {
      children[index] = child;
      this.saveChildren(children);
    }
  }

  deleteChild(childId: string) {
    const children = this.children().filter(c => c.id !== childId);
    this.saveChildren(children);
    
    // If deleted child was active, switch to another
    if (this.activeChildId() === childId) {
      this.setActiveChild(children.length > 0 ? children[0].id : null);
    }
  }

  getChild(childId: string): Child | undefined {
    return this.children().find(c => c.id === childId);
  }

  setActiveChild(childId: string | null) {
    const data = this.getData();
    data.activeChildId = childId;
    localStorage.setItem('baby_app_data', JSON.stringify(data));
    this.activeChildId.set(childId);
  }

  getActiveChild(): Child | undefined {
    const id = this.activeChildId();
    return id ? this.getChild(id) : undefined;
  }

  private getData(): StorageData {
    return JSON.parse(localStorage.getItem('baby_app_data') || '{"children":[],"activeChildId":null}') as StorageData;
  }

  hasChildren(): boolean {
    return this.children().length > 0;
  }

  // Legacy support for single child (BabyProfile)
  saveProfile(profile: { name: string; birthDate: string }) {
    const child: Child = {
      id: this.generateId(),
      name: profile.name,
      birthDate: profile.birthDate,
      createdAt: new Date().toISOString()
    };
    this.addChild(child);
    this.setActiveChild(child.id);
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}