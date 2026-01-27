import { Injectable, signal, inject, OnDestroy } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { filter } from 'rxjs';

export interface ModalState {
  terms: boolean;
  privacy: boolean;
  addChild: boolean;
  syncMode: boolean;
  selectDriveChildren: boolean;
  proSuccess: boolean;
  driveReminder: boolean;
  addMeasurement: boolean;
  addMedicine: boolean;
  addFeeding: boolean;
  addDiaper: boolean;
  addFood: boolean;
  addFormula: boolean;
  addVaccine: boolean;
  addSleep: boolean;
  tummyTimeForm: boolean;
  deleteTummyTime: boolean;
  editChild: boolean;
  deleteChild: boolean;
  phoneNumbers: boolean;
  editPhoneNumbers: boolean;
  showProgressModal: boolean;
  errorModal: boolean;
  confirmModal: boolean;
  freeTrialWelcome: boolean;
  proGuestModal: boolean;
}

@Injectable({ providedIn: 'root' })
export class ModalService implements OnDestroy {
  private router = inject(Router);
  private translate = inject(TranslateService);
  private popstateListener: (() => void) | null = null;
  
  modalState = signal<ModalState>({
    terms: false,
    privacy: false,
    addChild: false,
    syncMode: false,
    selectDriveChildren: false,
    proSuccess: false,
    driveReminder: false,
    addMeasurement: false,
    addMedicine: false,
    addFeeding: false,
    addDiaper: false,
    addFood: false,
    addFormula: false,
    addVaccine: false,
    addSleep: false,
    tummyTimeForm: false,
    deleteTummyTime: false,
    editChild: false,
    deleteChild: false,
    phoneNumbers: false,
    editPhoneNumbers: false,
    showProgressModal: false,
    errorModal: false,
    confirmModal: false,
    freeTrialWelcome: false,
    proGuestModal: false
  });

  errorTitle = signal(this.translate.instant('common.error'));
  errorMessage = signal('');

  confirmTitle = signal('');
  confirmMessage = signal('');
  confirmYesLabel = signal('Da');
  confirmNoLabel = signal('Nu');
  private confirmResolver: ((value: boolean) => void) | null = null;

  // Pro guest modal
  proGuestTrialDaysLeft = signal<number | null>(null);
  proGuestHasUsedTrial = signal(false);
  proGuestFeatureName = signal('');

  constructor() {
    // Listen to navigation events to close modals when user navigates
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        // Check if there's a modal=X param in the URL
        const currentUrl = this.router.url;
        const hasModalParam = currentUrl.includes('modal=');
        
        if (!hasModalParam) {
          // If no modal param, close all modals
          this.closeAllModals();
        } else {
          // Only the specified modal should be open
          this.handleModalParam(currentUrl);
        }
      });

    // Handle browser back button
    this.popstateListener = () => {
      this.closeAllModals();
    };
    window.addEventListener('popstate', this.popstateListener);
  }

  ngOnDestroy() {
    if (this.popstateListener) {
      window.removeEventListener('popstate', this.popstateListener);
    }
  }

  private handleModalParam(url: string) {
    // Reset all modals
    this.modalState.set({
      terms: false,
      privacy: false,
      addChild: false,
      syncMode: false,
      selectDriveChildren: false,
      proSuccess: false,
      driveReminder: false,
      addMeasurement: false,
      addMedicine: false,
      addFeeding: false,
      addDiaper: false,
      addFood: false,
      addFormula: false,
      addVaccine: false,
      addSleep: false,
      tummyTimeForm: false,
      deleteTummyTime: false,
      editChild: false,
      deleteChild: false,
      phoneNumbers: false,
      editPhoneNumbers: false,
      showProgressModal: false,
      errorModal: false,
      confirmModal: false,
      freeTrialWelcome: false,
      proGuestModal: false
    });

    // Open the requested modal based on URL param
    const params = new URLSearchParams(new URL(url, window.location.origin).search);
    const modal = params.get('modal');

    if (!modal) return;

    this.modalState.update(state => {
      const updated = { ...state };
      if (modal in updated) {
        (updated as any)[modal] = true;
      }
      return updated;
    });
  }

  private closeAllModals() {
    this.modalState.set({
      terms: false,
      privacy: false,
      addChild: false,
      syncMode: false,
      selectDriveChildren: false,
      proSuccess: false,
      driveReminder: false,
      addMeasurement: false,
      addMedicine: false,
      addFeeding: false,
      addDiaper: false,
      addFood: false,
      addFormula: false,
      addVaccine: false,
      addSleep: false,
      tummyTimeForm: false,
      deleteTummyTime: false,
      editChild: false,
      deleteChild: false,
      phoneNumbers: false,
      editPhoneNumbers: false,
      showProgressModal: false,
      errorModal: false,
      confirmModal: false,
      freeTrialWelcome: false,
      proGuestModal: false
    });
  }

  private addModalToUrl(modalName: string) {
    const currentUrl = new URL(window.location.href);
    currentUrl.searchParams.set('modal', modalName);
    window.history.pushState({ modal: modalName }, '', currentUrl.toString());
  }

  private removeModalFromUrl() {
    const currentUrl = new URL(window.location.href);
    currentUrl.searchParams.delete('modal');
    window.history.replaceState({}, '', currentUrl.toString());
  }

  private toggleModal(modalName: keyof ModalState) {
    this.modalState.update(state => {
      const newState = { ...state };
      const isOpen = (newState as any)[modalName];
      (newState as any)[modalName] = !isOpen;
      this.toggleModalInUrl(modalName, !isOpen);
      return newState;
    });
  }

  private openModal(modalName: keyof ModalState) {
    this.addModalToUrl(modalName);
    this.modalState.update(state => ({
      ...state,
      [modalName]: true
    }));
  }

  private closeModal(modalName: keyof ModalState) {
    this.removeModalFromUrl();
    this.modalState.update(state => ({
      ...state,
      [modalName]: false
    }));
  }

  private toggleModalInUrl(modalName: string, isOpen: boolean) {
    const currentUrl = new URL(window.location.href);
    if (isOpen) {
      currentUrl.searchParams.set('modal', modalName);
      window.history.pushState({ modal: modalName }, '', currentUrl.toString());
    } else {
      currentUrl.searchParams.delete('modal');
      window.history.replaceState({}, '', currentUrl.toString());
    }
  }

  // Landing modals
  toggleTerms() { this.toggleModal('terms'); }
  openTerms() { this.openModal('terms'); }
  closeTerms() { this.closeModal('terms'); }

  togglePrivacy() { this.toggleModal('privacy'); }
  openPrivacy() { this.openModal('privacy'); }
  closePrivacy() { this.closeModal('privacy'); }
  toggleAddChild() { this.toggleModal('addChild'); }
  openAddChild() { this.openModal('addChild'); }
  closeAddChild() { this.closeModal('addChild'); }

  toggleDeleteChild() { this.toggleModal('deleteChild'); }
  openDeleteChild() { this.openModal('deleteChild'); }
  closeDeleteChild() { this.closeModal('deleteChild'); }

  toggleEditChild() { this.toggleModal('editChild'); }
  openEditChild() { this.openModal('editChild'); }
  closeEditChild() { this.closeModal('editChild'); }

  togglePhoneNumbers() { this.toggleModal('phoneNumbers'); }
  openPhoneNumbers() { this.openModal('phoneNumbers'); }
  closePhoneNumbers() { this.closeModal('phoneNumbers'); }

  toggleEditPhoneNumbers() { this.toggleModal('editPhoneNumbers'); }
  openEditPhoneNumbers() { this.openModal('editPhoneNumbers'); }
  closeEditPhoneNumbers() { this.closeModal('editPhoneNumbers'); }

  // Feature modals
  toggleAddMeasurement() { this.toggleModal('addMeasurement'); }
  openAddMeasurement() { this.openModal('addMeasurement'); }
  closeAddMeasurement() { this.closeModal('addMeasurement'); }

  toggleAddMedicine() { this.toggleModal('addMedicine'); }
  openAddMedicine() { this.openModal('addMedicine'); }
  closeAddMedicine() { this.closeModal('addMedicine'); }

  toggleAddFeeding() { this.toggleModal('addFeeding'); }
  openAddFeeding() { this.openModal('addFeeding'); }
  closeAddFeeding() { this.closeModal('addFeeding'); }

  toggleAddDiaper() { this.toggleModal('addDiaper'); }
  openAddDiaper() { this.openModal('addDiaper'); }
  closeAddDiaper() { this.closeModal('addDiaper'); }

  toggleAddFood() { this.toggleModal('addFood'); }
  openAddFood() { this.openModal('addFood'); }
  closeAddFood() { this.closeModal('addFood'); }

  toggleAddFormula() { this.toggleModal('addFormula'); }
  openAddFormula() { this.openModal('addFormula'); }
  closeAddFormula() { this.closeModal('addFormula'); }

  toggleAddVaccine() { this.toggleModal('addVaccine'); }
  openAddVaccine() { this.openModal('addVaccine'); }
  closeAddVaccine() { this.closeModal('addVaccine'); }

  toggleAddSleep() { this.toggleModal('addSleep'); }
  openAddSleep() { this.openModal('addSleep'); }
  closeAddSleep() { this.closeModal('addSleep'); }

  toggleTummyTimeForm() { this.toggleModal('tummyTimeForm'); }
  openTummyTimeForm() { this.openModal('tummyTimeForm'); }
  closeTummyTimeForm() { this.closeModal('tummyTimeForm'); }

  toggleDeleteTummyTime() { this.toggleModal('deleteTummyTime'); }
  openDeleteTummyTime() { this.openModal('deleteTummyTime'); }
  closeDeleteTummyTime() { this.closeModal('deleteTummyTime'); }

  openError(title: string, message: string) {
    this.errorTitle.set(title || this.translate.instant('common.error'));
    this.errorMessage.set(message || this.translate.instant('common.errorOccurred'));
    this.modalState.update(state => ({ ...state, errorModal: true }));
  }

  closeError() {
    this.errorTitle.set(this.translate.instant('common.error'));
    this.errorMessage.set('');
    this.modalState.update(state => ({ ...state, errorModal: false }));
  }

  openConfirm(title: string, message: string, yesLabel = '', noLabel = ''): Promise<boolean> {
    this.confirmTitle.set(title);
    this.confirmMessage.set(message);
    this.confirmYesLabel.set(yesLabel || this.translate.instant('common.yes'));
    this.confirmNoLabel.set(noLabel || this.translate.instant('common.no'));
    this.modalState.update(state => ({ ...state, confirmModal: true }));

    return new Promise<boolean>((resolve) => {
      this.confirmResolver = resolve;
    });
  }

  confirmYes() {
    if (this.confirmResolver) {
      this.confirmResolver(true);
      this.confirmResolver = null;
    }
    this.closeConfirm();
  }

  confirmNo() {
    if (this.confirmResolver) {
      this.confirmResolver(false);
      this.confirmResolver = null;
    }
    this.closeConfirm();
  }

  closeConfirm() {
    if (this.confirmResolver) {
      this.confirmResolver(false);
      this.confirmResolver = null;
    }
    this.confirmTitle.set('');
    this.confirmMessage.set('');
    this.confirmYesLabel.set('Da');
    this.confirmNoLabel.set('Nu');
    this.modalState.update(state => ({ ...state, confirmModal: false }));
  }

  // App-level modals
  openSyncMode() { this.openModal('syncMode'); }
  closeSyncMode() { this.closeModal('syncMode'); }

  openSelectDriveChildren() { this.openModal('selectDriveChildren'); }
  closeSelectDriveChildren() { this.closeModal('selectDriveChildren'); }

  openProSuccess() { this.openModal('proSuccess'); }
  closeProSuccess() { this.closeModal('proSuccess'); }

  // Drive reminder modal
  openDriveReminder() { this.openModal('driveReminder'); }
  closeDriveReminder() { this.closeModal('driveReminder'); }

  toggleShowProgressModal() { this.toggleModal('showProgressModal'); }
  openShowProgressModal() { this.openModal('showProgressModal'); }
  closeShowProgressModal() { this.closeModal('showProgressModal'); }

  // Free trial welcome modal
  openFreeTrialWelcome() { this.openModal('freeTrialWelcome'); }
  closeFreeTrialWelcome() { this.closeModal('freeTrialWelcome'); }

  // Pro guest modal
  openProGuestModal(featureName: string = '', trialDaysLeft: number | null = null, hasUsedTrial: boolean = false) {
    this.proGuestFeatureName.set(featureName);
    this.proGuestTrialDaysLeft.set(trialDaysLeft);
    this.proGuestHasUsedTrial.set(hasUsedTrial);
    this.openModal('proGuestModal');
  }

  closeProGuestModal() {
    this.closeModal('proGuestModal');
    this.proGuestFeatureName.set('');
    this.proGuestTrialDaysLeft.set(null);
    this.proGuestHasUsedTrial.set(false);
  }
}
