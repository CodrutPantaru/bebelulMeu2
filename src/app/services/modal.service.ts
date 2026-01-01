import { Injectable, signal } from '@angular/core';

export interface ModalState {
  addChild: boolean;
  syncMode: boolean;
}

@Injectable({ providedIn: 'root' })
export class ModalService {
  modalState = signal<ModalState>({
    addChild: false,
    syncMode: false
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
}
