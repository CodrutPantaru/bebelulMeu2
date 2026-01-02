import { Injectable, signal } from '@angular/core';

export interface ModalState {
  addChild: boolean;
  syncMode: boolean;
  selectDriveChildren: boolean;
  proSuccess: boolean;
}

@Injectable({ providedIn: 'root' })
export class ModalService {
  modalState = signal<ModalState>({
    addChild: false,
    syncMode: false,
    selectDriveChildren: false,
    proSuccess: false
  });

  openAddChild() {
    this.modalState.update(state => ({ ...state, addChild: true }));
  }

  closeAddChild() {
    this.modalState.update(state => ({ ...state, addChild: false }));
  }

  openSyncMode() {
    this.modalState.update(state => ({ ...state, syncMode: true }));
  }

  closeSyncMode() {
    this.modalState.update(state => ({ ...state, syncMode: false }));
  }

  openSelectDriveChildren() {
    this.modalState.update(state => ({ ...state, selectDriveChildren: true }));
  }

  closeSelectDriveChildren() {
    this.modalState.update(state => ({ ...state, selectDriveChildren: false }));
  }

  openProSuccess() {
    this.modalState.update(state => ({ ...state, proSuccess: true }));
  }

  closeProSuccess() {
    this.modalState.update(state => ({ ...state, proSuccess: false }));
  }
}
