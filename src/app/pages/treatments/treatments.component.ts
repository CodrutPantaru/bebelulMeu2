import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, computed, signal, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { TreatmentService } from '../../services/treatment.service';
import { StorageService } from '../../services/storage.service';
import { MedicineService } from '../../services/medicine.service';
import { ModalService } from '../../services/modal.service';
import { ToastService } from '../../services/toast.service';
import { TimerNotificationService } from '../../services/timer-notification.service';
import { Treatment, TreatmentDose, TreatmentStatus, TreatmentFrequency } from '../../models/treatment.model';
import { MedicineUnit } from '../../models/medicine.model';
import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';import { SelectOnFocusDirective } from '../../directives/select-on-focus.directive';
import { NumberInputDirective } from '../../directives/number-input.directive';
import { Header } from '../../components/header/header';
import { AnalyticsService } from '../../services/analytics.service';

type TreatmentFormState = {
  condition: string;
  medicineName: string;
  medicineId?: string;
  dosage: string;
  frequency: TreatmentFrequency;
  startDate: string;
  durationDays: number;
  notes: string;
};

type DoseFormState = {
  takenAt: string;
  takenTime: string;
  notes: string;
  skipped: boolean;
};

@Component({
  selector: 'app-treatments',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, Header, PageFooterComponent, ModalLayoutComponent, SelectOnFocusDirective],
  templateUrl: './treatments.component.html',
  styleUrls: ['./treatments.component.css']
})
export class TreatmentsComponent {
  private document = inject(DOCUMENT);
  treatmentService = inject(TreatmentService);
  storage = inject(StorageService);
  medicineService = inject(MedicineService);
  modal = inject(ModalService);
  toast = inject(ToastService);
  private timerNotification = inject(TimerNotificationService);
  private sanitizer = inject(DomSanitizer);
  private translate = inject(TranslateService);
  private analytics = inject(AnalyticsService);

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  Math = Math;

  private getDefaultConditionLabel(): string {
    return this.translate.instant('treatments.defaultCondition');
  }

  private isDefaultConditionLabel(condition: string): boolean {
    return condition === this.getDefaultConditionLabel();
  }

  availableMedicines = computed(() => {
    return this.medicineService.getAll()().filter(m => m.status === 'active');
  });

  dosagePlaceholder = computed(() => {
    const unit = this.medicineUnit();
    if (!unit) return this.translate.instant('treatments.placeholders.dosage.default');
    switch (unit) {
      case 'ml':
        return this.translate.instant('treatments.placeholders.dosage.ml');
      case 'comprimate':
        return this.translate.instant('treatments.placeholders.dosage.pills');
      case 'capsule':
        return this.translate.instant('treatments.placeholders.dosage.capsules');
      case 'plicuri':
        return this.translate.instant('treatments.placeholders.dosage.sachets');
      case 'doze':
        return this.translate.instant('treatments.placeholders.dosage.doses');
      case 'picaturi':
        return this.translate.instant('treatments.placeholders.dosage.drops');
      default:
        return this.translate.instant('treatments.placeholders.dosage.default');
    }
  });

  getMedicineStock(medicineName: string, medicineId?: string): { quantity: number; unit: string; initialQuantity: number } | null {
    let medicine;
    // Use medicineId for accurate lookup (handles duplicate names)
    if (medicineId) {
      medicine = this.availableMedicines().find(m => m.id === medicineId);
    }
    // Fallback to name search if medicineId not provided
    if (!medicine) {
      medicine = this.availableMedicines().find(m => m.name === medicineName);
    }
    return medicine ? { quantity: medicine.quantity, unit: medicine.unit, initialQuantity: medicine.initialQuantity } : null;
  }

  private readonly defaultTreatmentForm: TreatmentFormState = {
    condition: '',
    medicineName: '',
    medicineId: undefined,
    dosage: '',
    frequency: 'daily',
    startDate: new Date().toISOString().split('T')[0],
    durationDays: 7,
    notes: ''
  };

  private readonly defaultDoseForm: DoseFormState = {
    takenAt: new Date().toISOString().split('T')[0],
    takenTime: new Date().toTimeString().slice(0, 5),
    notes: '',
    skipped: false
  };

  editingTreatmentId = signal<string | null>(null);
  treatmentForm = signal<TreatmentFormState>({ ...this.defaultTreatmentForm });
  doseForm = signal<DoseFormState>({ ...this.defaultDoseForm });
  selectedTreatmentForDose = signal<Treatment | null>(null);
  medicineUnit = signal<string | null>(null);
  medicineInputMode = signal<'manual' | 'select'>('manual');

  // Start time for treatments (separate from startDate)
  private _formStartTime = new Date().toTimeString().slice(0, 5); // Default to current time
  get formStartTime() { return this._formStartTime; }
  set formStartTime(value: string) { this._formStartTime = value; }

  // Custom frequency minutes
  formCustomMinutes = 30; // Default 30 minutes

  // New medicine form fields
  formMedicineProducer = '';
  formMedicineUnit: MedicineUnit = 'doze';
  formMedicineQuantity = 0;
  formMedicineShelfLifeDays = 365;
  formMedicineNotes = '';
  formMedicineIsOpened = false;
  formMedicineOpenedAt = '';

  // Real-time timer for next dose display
  currentTime = signal(new Date());

  // Notification settings
  notificationPermissionGranted = computed(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted';
    }
    return false;
  });

  showHealConfirm = signal(false);
  conditionToHeal = signal<string | null>(null);

  showTreatmentModal = signal(false);
  showDoseModal = signal(false);
  showDeleteConfirm = signal(false);
  showConditionModal = signal(false);
  treatmentToDelete = signal<string | null>(null);
  conditionLocked = signal(false);
  newConditionName = signal('');
  savedConditions = signal<string[]>([]);

  currentChild = computed(() => {
    const activeId = this.storage.activeChildId();
    if (!activeId) return null;
    return this.storage.children().find(c => c.id === activeId) || null;
  });

  treatments = computed(() => {
    const child = this.currentChild();
    if (!child) return [];
    return this.treatmentService.getTreatmentsByChild(child.id)()
      .sort((a, b) => {
        // Sort: active first, then by startDate desc
        if (a.status === 'active' && b.status !== 'active') return -1;
        if (a.status !== 'active' && b.status === 'active') return 1;
        return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
      });
  });

  activeTreatments = computed(() => {
    const groups = this.groupedTreatments();
    return groups.filter(group => group.treatments.some(t => t.status === 'active'));
  });

  // Group treatments by condition
  groupedTreatments = computed(() => {
    const treatments = this.treatments();
    const groups = new Map<string, Treatment[]>();
    const defaultCondition = this.getDefaultConditionLabel();
    
    treatments.forEach(treatment => {
      const key = treatment.condition || defaultCondition;
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(treatment);
    });
    
    // Add saved conditions that don't have treatments yet
    this.savedConditions().forEach(condition => {
      if (!groups.has(condition)) {
        groups.set(condition, []);
      }
    });
    
    return Array.from(groups.entries()).map(([condition, treatments]) => ({
      condition,
      treatments,
      isHealed: treatments.length > 0 && treatments.every(t => t.status === 'healed')
    }));
  });

  isConditionHealed(condition: string): boolean {
    const defaultCondition = this.getDefaultConditionLabel();
    const treatmentsInCondition = this.treatments().filter(t => (t.condition || defaultCondition) === condition);
    return treatmentsInCondition.length > 0 && treatmentsInCondition.every(t => t.status === 'healed');
  }

  isTreatmentFormValid = computed(() => {
    const f = this.treatmentForm();
    return f.medicineName.trim().length > 0 && 
           f.dosage.trim().length > 0 &&
           f.durationDays > 0;
  });

  openTreatmentModal(treatment?: Treatment) {
    if (treatment) {
      this.editingTreatmentId.set(treatment.id);
      this.treatmentForm.set({
        condition: treatment.condition || '',
        medicineName: treatment.medicineName,
        dosage: treatment.dosage,
        frequency: treatment.frequency,
        startDate: treatment.startDate.split('T')[0],
        durationDays: treatment.durationDays || 7,
        notes: treatment.notes || ''
      });
      this.medicineInputMode.set('select');
      this.formMedicineProducer = '';
      this.formMedicineUnit = 'doze';
      this.formMedicineQuantity = 0;
      this.formMedicineShelfLifeDays = 365;
      this.formMedicineNotes = '';
      this.formMedicineIsOpened = false;
      this.formMedicineOpenedAt = '';
      this.conditionLocked.set(false);
    } else {
      this.editingTreatmentId.set(null);
      this.treatmentForm.set({ ...this.defaultTreatmentForm });
      this.medicineInputMode.set('manual');
      this.formMedicineProducer = '';
      this.formMedicineUnit = 'doze';
      this.formMedicineQuantity = 0;
      this.formMedicineShelfLifeDays = 365;
      this.formMedicineNotes = '';
      this.formMedicineIsOpened = false;
      this.formMedicineOpenedAt = '';
      this._formStartTime = new Date().toTimeString().slice(0, 5);
      this.conditionLocked.set(false);
    }
    this.showTreatmentModal.set(true);
  }

  openTreatmentModalWithCondition(condition: string) {
    // Check if all treatments in this condition are healed
    const defaultCondition = this.getDefaultConditionLabel();
    const treatmentsInCondition = this.treatments().filter(t => (t.condition || defaultCondition) === condition);
    const allHealed = treatmentsInCondition.length > 0 && treatmentsInCondition.every(t => t.status === 'healed');
    
    if (allHealed) {
      this.toast.error(this.translate.instant('modals.errors.conditionCured'), 3000);
      return;
    }
    
    this.editingTreatmentId.set(null);
    this.treatmentForm.set({ 
      ...this.defaultTreatmentForm,
      condition: this.isDefaultConditionLabel(condition) ? '' : condition
    });
    this.medicineInputMode.set('manual');
    this.formMedicineProducer = '';
    this.formMedicineUnit = 'doze';
    this.formMedicineQuantity = 0;
    this.formMedicineShelfLifeDays = 365;
    this.formMedicineNotes = '';
    this.formMedicineIsOpened = false;
    this.formMedicineOpenedAt = '';
    this._formStartTime = new Date().toTimeString().slice(0, 5);
    this.conditionLocked.set(true);
    this.showTreatmentModal.set(true);
  }

  closeTreatmentModal() {
    this.showTreatmentModal.set(false);
    this.editingTreatmentId.set(null);
    this.treatmentForm.set({ ...this.defaultTreatmentForm });
    this.medicineInputMode.set('select');
    this.formMedicineProducer = '';
    this.formMedicineUnit = 'doze';
    this.formMedicineQuantity = 0;
    this.formMedicineShelfLifeDays = 365;
    this.formMedicineNotes = '';
    this.formMedicineIsOpened = false;
    this.formMedicineOpenedAt = '';
    this.conditionLocked.set(false);
    this.medicineUnit.set(null);
  }

  onMedicineSelected(medicineId: string) {
    if (medicineId === 'manual') {
      // User selected "Medicament Nou"
      this.medicineInputMode.set('manual');
      this.treatmentForm.update(f => ({ 
        ...f, 
        medicineName: '',
        medicineId: undefined,
        dosage: ''
      }));
      this.medicineUnit.set(null);
    } else if (medicineId === '') {
      // Clear selection
      this.medicineInputMode.set('select');
      this.treatmentForm.update(f => ({ 
        ...f, 
        medicineName: '',
        medicineId: undefined,
        dosage: ''
      }));
      this.medicineUnit.set(null);
    } else {
      // User selected an existing medicine (now using medicineId instead of name)
      const medicine = this.availableMedicines().find(m => m.id === medicineId);
      if (medicine) {
        this.medicineInputMode.set('select');
        this.treatmentForm.update(f => ({ 
          ...f, 
          medicineName: medicine.name,
          medicineId: medicine.id,
          dosage: medicine.dosage.toString()
        }));
        this.medicineUnit.set(medicine.unit);
      }
    }
  }

  openConditionModal() {
    this.newConditionName.set('');
    this.showConditionModal.set(true);
  }

  closeConditionModal() {
    const conditionName = this.newConditionName().trim();
    if (conditionName) {
      // Add to saved conditions if not already present
      if (!this.savedConditions().includes(conditionName)) {
        this.savedConditions.update(conditions => [...conditions, conditionName]);
      }
    }
    this.showConditionModal.set(false);
    this.newConditionName.set('');
  }

  saveConditionAndOpenTreatment() {
    const conditionName = this.newConditionName().trim();
    if (!conditionName) return;
    
    // Add to saved conditions if not already present
    if (!this.savedConditions().includes(conditionName)) {
      this.savedConditions.update(conditions => [...conditions, conditionName]);
    }
    
    this.showConditionModal.set(false);
    this.newConditionName.set('');
    this.openTreatmentModalWithCondition(conditionName);
  }

  selectConditionAndOpenTreatment(condition: string) {
    this.showConditionModal.set(false);
    this.newConditionName.set('');
    this.openTreatmentModalWithCondition(condition);
  }

  saveTreatment() {
    const child = this.currentChild();
    if (!child || !this.isTreatmentFormValid()) return;

    const form = this.treatmentForm();
    const editingId = this.editingTreatmentId();

    // Combine date and time for startDate
    const startDateTime = this.formStartTime 
      ? `${form.startDate}T${this.formStartTime}:00`
      : `${form.startDate}T00:00:00`;

    if (editingId) {
      this.treatmentService.updateTreatment(editingId, {
        condition: form.condition,
        medicineName: form.medicineName,
        medicineId: form.medicineId,
        dosage: form.dosage,
        frequency: form.frequency,
        customMinutes: form.frequency === 'custom' ? this.formCustomMinutes : undefined,
        startDate: startDateTime,
        durationDays: form.durationDays,
        notes: form.notes
      });
      this.toast.success(this.translate.instant('toasts.success.treatmentUpdated'));
    } else {
      let medicineIdToUse = form.medicineId;

      // Create medicine first if in manual mode
      if (this.medicineInputMode() === 'manual' && form.medicineName) {
        const openedAt = this.formMedicineIsOpened && this.formMedicineOpenedAt
          ? new Date(this.formMedicineOpenedAt).toISOString()
          : '';

        const createdMedicine = this.medicineService.addMedicine({
          name: form.medicineName,
          producer: this.formMedicineProducer,
          unit: this.formMedicineUnit,
          dosage: 0, // Dosage per unit - can be set later
          openedAt: openedAt,
          quantity: this.formMedicineQuantity,
          initialQuantity: this.formMedicineQuantity,
          shelfLifeDays: this.formMedicineShelfLifeDays,
          price: 0,
          notes: this.formMedicineNotes
        });
        medicineIdToUse = createdMedicine.id;
      }

      this.treatmentService.addTreatment({
        childId: child.id,
        condition: form.condition,
        medicineName: form.medicineName,
        medicineId: medicineIdToUse,
        dosage: form.dosage,
        frequency: form.frequency,
        customMinutes: form.frequency === 'custom' ? this.formCustomMinutes : undefined,
        startDate: startDateTime,
        durationDays: form.durationDays,
        notes: form.notes,
        status: 'active'
      });
      this.analytics.trackCoreAction('treatment_created', 'treatments');
      this.toast.success(this.translate.instant('toasts.success.treatmentAdded'));
    }

    this.closeTreatmentModal();
  }

  confirmDeleteTreatment(id: string) {
    this.treatmentToDelete.set(id);
    this.showDeleteConfirm.set(true);
  }

  deleteTreatment() {
    const id = this.treatmentToDelete();
    if (!id) return;

    this.treatmentService.deleteTreatment(id);
    this.toast.success(this.translate.instant('toasts.success.treatmentDeleted'));
    this.showDeleteConfirm.set(false);
    this.treatmentToDelete.set(null);
  }

  cancelDelete() {
    this.showDeleteConfirm.set(false);
    this.treatmentToDelete.set(null);
  }

  updateTreatmentStatus(id: string, status: TreatmentStatus) {
    this.treatmentService.updateTreatment(id, { status });
    const statusLabel = this.getStatusLabel(status);
    this.toast.success(this.translate.instant('toasts.success.treatmentStatus', { status: statusLabel }));
  }

  markConditionAsHealed(condition: string) {
    this.conditionToHeal.set(condition);
    this.showHealConfirm.set(true);
  }

  cancelHealCondition() {
    this.showHealConfirm.set(false);
    this.conditionToHeal.set(null);
  }

  confirmHealCondition() {
    const condition = this.conditionToHeal();
    if (!condition) return;

    const defaultCondition = this.getDefaultConditionLabel();
    const treatmentsInCondition = this.treatments().filter(t => (t.condition || defaultCondition) === condition);
    treatmentsInCondition.forEach(t => {
      this.treatmentService.updateTreatment(t.id, { status: 'healed' });
    });
    this.toast.success(this.translate.instant('toasts.success.conditionCured', { condition: condition }));
    this.cancelHealCondition();
  }

  reactivateCondition(condition: string) {
    const defaultCondition = this.getDefaultConditionLabel();
    const treatmentsInCondition = this.treatments().filter(t => (t.condition || defaultCondition) === condition);
    treatmentsInCondition.forEach(t => {
      this.treatmentService.updateTreatment(t.id, { status: 'active' });
    });
    this.toast.success(this.translate.instant('toasts.success.conditionReactivated', { condition: condition }), 2500);
  }

  openDoseModal(treatment: Treatment) {
    this.selectedTreatmentForDose.set(treatment);
    this.doseForm.set({
      ...this.defaultDoseForm,
      takenAt: new Date().toISOString().split('T')[0],
      takenTime: new Date().toTimeString().slice(0, 5)
    });
    this.showDoseModal.set(true);
  }

  closeDoseModal() {
    this.showDoseModal.set(false);
    this.selectedTreatmentForDose.set(null);
    this.doseForm.set({ ...this.defaultDoseForm });
  }

  saveDose() {
    const treatment = this.selectedTreatmentForDose();
    if (!treatment) return;

    const form = this.doseForm();
    const takenAt = `${form.takenAt}T${form.takenTime}:00`;

    this.treatmentService.addDose({
      treatmentId: treatment.id,
      childId: treatment.childId,
      takenAt,
      dosage: treatment.dosage,
      notes: form.notes,
      skipped: form.skipped
    });

    // Update medicine quantity if not skipped
    if (!form.skipped) {
      // Use medicineId for accurate medicine lookup (handles duplicate names)
      let medicine = null;
      if (treatment.medicineId) {
        medicine = this.availableMedicines().find(m => m.id === treatment.medicineId);
      }
      // Fallback to name search if medicineId not found
      if (!medicine) {
        medicine = this.availableMedicines().find(m => m.name === treatment.medicineName);
      }
      
      if (medicine) {
        // Parse dosage to number (should be the numeric part)
        const dosageNumber = parseFloat(treatment.dosage) || 1;
        
        // Check if medicine quantity is sufficient
        if (medicine.quantity < dosageNumber) {
          this.toast.error(
            this.translate.instant('toasts.error.insufficientStock', {
              name: medicine.name,
              available: medicine.quantity,
              required: dosageNumber
            }),
            4000
          );
          // Don't update medicine if quantity is insufficient
          return;
        }
        
        this.medicineService.updateMedicine(medicine.id, {
          ...medicine,
          quantity: Math.max(0, medicine.quantity - dosageNumber)
        });
      }
    }

    this.toast.success(form.skipped ? this.translate.instant('toasts.success.doseSkipped') : this.translate.instant('toasts.success.doseRecorded'));
    this.analytics.trackCoreAction('dose_logged', 'treatments');
    this.closeDoseModal();
  }

  getTreatmentDoses(treatmentId: string) {
    return computed(() => 
      this.treatmentService.getDosesByTreatment(treatmentId)()
        .sort((a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime())
    );
  }

  getFrequencyLabel(frequency: TreatmentFrequency): string {
    return this.translate.instant(`treatments.frequencyLabels.${frequency}`);
  }

  getStatusLabel(status: TreatmentStatus): string {
    return this.translate.instant(`treatments.statusLabels.${status}`);
  }

  getStatusColor(status: TreatmentStatus): string {
    const colors: Record<TreatmentStatus, string> = {
      'active': 'bg-green-100 text-green-800 border-green-300',
      'completed': 'bg-blue-100 text-blue-800 border-blue-300',
      'paused': 'bg-yellow-100 text-yellow-800 border-yellow-300',
      'cancelled': 'bg-red-100 text-red-800 border-red-300',
      'healed': 'bg-emerald-100 text-emerald-800 border-emerald-300'
    };
    return colors[status];
  }

  getDaysRemaining(treatment: Treatment): number | null {
    if (!treatment.durationDays) return null;
    const start = new Date(treatment.startDate);
    const end = new Date(start);
    end.setDate(end.getDate() + treatment.durationDays);
    const today = new Date();
    const diff = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  }

  // Getters and setters for ngModel binding
  get formCondition() { return this.treatmentForm().condition; }
  set formCondition(value: string) { this.treatmentForm.update(f => ({ ...f, condition: value })); }
  
  get formMedicineName() { return this.treatmentForm().medicineName; }
  set formMedicineName(value: string) { this.treatmentForm.update(f => ({ ...f, medicineName: value })); }
  
  get formMedicineId() { return this.treatmentForm().medicineId; }
  set formMedicineId(value: string | undefined) { this.treatmentForm.update(f => ({ ...f, medicineId: value })); }
  
  get formDosage() { return this.treatmentForm().dosage ? parseFloat(this.treatmentForm().dosage) : ''; }
  set formDosage(value: string | number) { 
    const numValue = typeof value === 'number' ? value.toString() : value;
    this.treatmentForm.update(f => ({ ...f, dosage: numValue })); 
  }
  
  get formFrequency() { return this.treatmentForm().frequency; }
  set formFrequency(value: TreatmentFrequency) { this.treatmentForm.update(f => ({ ...f, frequency: value })); }
  
  get formStartDate() { return this.treatmentForm().startDate; }
  set formStartDate(value: string) { this.treatmentForm.update(f => ({ ...f, startDate: value })); }
  
  get formDurationDays() { return this.treatmentForm().durationDays; }
  set formDurationDays(value: number) { this.treatmentForm.update(f => ({ ...f, durationDays: value })); }
  
  get formNotes() { return this.treatmentForm().notes; }
  set formNotes(value: string) { this.treatmentForm.update(f => ({ ...f, notes: value })); }

  get doseFormTakenAt() { return this.doseForm().takenAt; }
  set doseFormTakenAt(value: string) { this.doseForm.update(f => ({ ...f, takenAt: value })); }
  
  get doseFormTakenTime() { return this.doseForm().takenTime; }
  set doseFormTakenTime(value: string) { this.doseForm.update(f => ({ ...f, takenTime: value })); }
  
  get doseFormNotes() { return this.doseForm().notes; }
  set doseFormNotes(value: string) { this.doseForm.update(f => ({ ...f, notes: value })); }
  
  get doseFormSkipped() { return this.doseForm().skipped; }
  set doseFormSkipped(value: boolean) { this.doseForm.update(f => ({ ...f, skipped: value })); }

  // Notification methods
  medicationNotificationMinutesBefore = signal(5);
  medicationNotificationsEnabled = signal(true);

  requestMedicationNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          this.toast.success(this.translate.instant('toasts.success.medNotificationsEnabled'), 3000);
        }
      });
    }
  }

  setMedicationNotificationBefore(minutes: number) {
    this.medicationNotificationMinutesBefore.set(minutes);
    localStorage.setItem('medicationNotificationMinutesBefore', minutes.toString());
    this.toast.success(this.translate.instant('toasts.success.medNotificationsBefore', { minutes: minutes }), 3000);
  }

  toggleMedicationNotifications() {
    const newValue = !this.medicationNotificationsEnabled();
    this.medicationNotificationsEnabled.set(newValue);
    localStorage.setItem('medicationNotificationsEnabled', newValue.toString());
    this.toast.success(newValue ? this.translate.instant('toasts.success.medNotificationsEnabled') : this.translate.instant('toasts.success.notificationsDisabled'), 3000);
  }

  ngOnInit() {
    // Load notification preferences from localStorage
    const savedMinutes = localStorage.getItem('medicationNotificationMinutesBefore');
    if (savedMinutes) {
      this.medicationNotificationMinutesBefore.set(parseInt(savedMinutes, 10));
    }
    
    const savedEnabled = localStorage.getItem('medicationNotificationsEnabled');
    if (savedEnabled !== null) {
      this.medicationNotificationsEnabled.set(savedEnabled === 'true');
    }

    // Start real-time timer for dose countdown
    setInterval(() => {
      this.currentTime.set(new Date());
      // Monitor treatment dose timers
      this.monitorTreatmentTimers();
    }, 1000);
  }

  private monitorTreatmentTimers(): void {
    const child = this.storage.getActiveChild();
    if (!child) return;

    const treatments = this.treatmentService.getTreatmentsByChild(child.id)();
    const activeTreatments = treatments.filter(t => t.status === 'active');

    activeTreatments.forEach(treatment => {
      const nextDoseTime = this.getNextDoseTime(treatment);
      if (nextDoseTime) {
        const now = new Date();
        const timeUntilDose = (nextDoseTime.getTime() - now.getTime()) / 1000; // in seconds

        if (timeUntilDose > 0 && timeUntilDose <= 3600) { // Monitor doses within 1 hour
          const timerId = `dose-${treatment.id}`;
          const doseTitle = `${treatment.medicineName} - ${treatment.dosage}`;

          // Register or update timer in notification service
          this.timerNotification.registerTimer(
            timerId,
            doseTitle,
            Math.ceil(timeUntilDose),
            3600, // 1 hour
            Math.max(300, Math.ceil(timeUntilDose * 0.1)) // 10% of remaining time, min 5 min
          );
        }
      }
    });
  }

  // Calculate next dose time for a treatment
  getNextDoseTime(treatment: Treatment): Date | null {
    if (!treatment || treatment.status !== 'active') return null;

    const lastDose = this.getTreatmentDoses(treatment.id)().sort((a, b) => 
      new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime()
    )[0];

    // If no doses taken yet, the next dose is the start date
    if (!lastDose) {
      const startDate = new Date(treatment.startDate);
      const now = new Date();
      
      // If start date is in the future, that's when the first dose should be
      if (startDate.getTime() > now.getTime()) {
        return startDate;
      }
      
      // If start date is in the past, calculate based on frequency from start date
      // This handles cases where treatment was started in the past but no doses recorded yet
    }

    const lastDoseTime = lastDose ? new Date(lastDose.takenAt) : new Date(treatment.startDate);
    const frequency = treatment.frequency;
    let nextDoseTime = new Date(lastDoseTime);

    switch (frequency) {
      case 'once':
        nextDoseTime.setDate(nextDoseTime.getDate() + 1);
        break;
      case 'daily':
        nextDoseTime.setDate(nextDoseTime.getDate() + 1);
        break;
      case 'twice-daily':
        nextDoseTime.setHours(nextDoseTime.getHours() + 12);
        break;
      case 'three-times-daily':
        nextDoseTime.setHours(nextDoseTime.getHours() + 8);
        break;
      case 'four-times-daily':
        nextDoseTime.setHours(nextDoseTime.getHours() + 6);
        break;
      case 'every-6h':
        nextDoseTime.setHours(nextDoseTime.getHours() + 6);
        break;
      case 'every-8h':
        nextDoseTime.setHours(nextDoseTime.getHours() + 8);
        break;
      case 'every-12h':
        nextDoseTime.setHours(nextDoseTime.getHours() + 12);
        break;
      case 'weekly':
        nextDoseTime.setDate(nextDoseTime.getDate() + 7);
        break;
      case 'custom':
        if (treatment.customMinutes) {
          nextDoseTime.setMinutes(nextDoseTime.getMinutes() + treatment.customMinutes);
        }
        break;
      case 'as-needed':
        return null; // As-needed doesn't have scheduled times
    }

    return nextDoseTime;
  }

  // Format time until next dose
  formatTimeUntilDose(nextDoseTime: Date | null): string {
    if (!nextDoseTime) return this.translate.instant('treatments.time.notScheduled');

    const now = this.currentTime();
    const diff = nextDoseTime.getTime() - now.getTime();

    if (diff <= 0) return this.translate.instant('treatments.time.now');

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    if (hours > 0) {
      return this.translate.instant('treatments.time.inHoursMinutes', { hours, minutes });
    } else if (minutes > 0) {
      return this.translate.instant('treatments.time.inMinutesSeconds', { minutes, seconds });
    }
    return this.translate.instant('treatments.time.inSeconds', { seconds });
  }

  isDoseDue(nextDoseTime: Date | null): boolean {
    if (!nextDoseTime) return false;
    const now = this.currentTime();
    return nextDoseTime.getTime() - now.getTime() <= 0;
  }

  getUnitIconSVG(unit: string): SafeHtml {
    const svgs: { [key: string]: string } = {
      'ml': `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;"><defs><linearGradient id="liquidGradient" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" style="stop-color:currentColor;stop-opacity:0.3" /><stop offset="100%" style="stop-color:currentColor;stop-opacity:1" /></linearGradient></defs><path d="M7 2h10c0.55 0 1 0.45 1 1v3c0 0.55-0.45 1-1 1H8c-0.55 0-1-0.45-1-1V3c0-0.55 0.45-1 1-1Z" fill="currentColor" opacity="0.4"/><path d="M8 6c-0.55 0-1 0.45-1 1v10c0 1.66 1.34 3 3 3h4c1.66 0 3-1.34 3-3V7c0-0.55-0.45-1-1-1H8Z" fill="url(#liquidGradient)"/><path d="M10 10h4M10 13h4" stroke="currentColor" stroke-width="0.8" opacity="0.5"/></svg>`,
      'comprimate': `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;"><rect x="3" y="3" width="18" height="18" rx="2.5" ry="2.5" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="8" r="1.8" fill="currentColor"/><circle cx="12" cy="8" r="1.8" fill="currentColor"/><circle cx="16" cy="8" r="1.8" fill="currentColor"/><circle cx="8" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="16" cy="12" r="1.8" fill="currentColor"/><circle cx="8" cy="16" r="1.8" fill="currentColor"/><circle cx="12" cy="16" r="1.8" fill="currentColor"/><circle cx="16" cy="16" r="1.8" fill="currentColor"/></svg>`,
      'capsule': `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;"><defs><linearGradient id="capsuleGradient" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" style="stop-color:currentColor;stop-opacity:0.6" /><stop offset="50%" style="stop-color:currentColor;stop-opacity:1" /><stop offset="100%" style="stop-color:currentColor;stop-opacity:0.6" /></linearGradient></defs><path d="M5 11c0-1.66 1.34-3 3-3h8c1.66 0 3 1.34 3 3s-1.34 3-3 3H8c-1.66 0-3-1.34-3-3Z" fill="url(#capsuleGradient)"/><ellipse cx="8" cy="11" rx="1.5" ry="2.5" fill="currentColor" opacity="0.3"/></svg>`,
      'plicuri': `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;"><g transform="translate(12, 12) rotate(-25) translate(-12, -12)"><rect x="4" y="7" width="16" height="10" rx="1" ry="1" fill="currentColor" opacity="0.8"/><path d="M4 7l8 5 8-5" stroke="currentColor" stroke-width="1" fill="none" stroke-linecap="round"/></g></svg>`,
      'doze': `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;"><defs><linearGradient id="spoonGradient" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" style="stop-color:currentColor;stop-opacity:0.5" /><stop offset="100%" style="stop-color:currentColor;stop-opacity:1" /></linearGradient></defs><path d="M6 9c0-1.5 1.34-2.7 3-2.7 1.66 0 3 1.2 3 2.7s-1.34 2.7-3 2.7c-1.66 0-3-1.2-3-2.7Z" fill="url(#spoonGradient)"/><path d="M9 12v7c0 0.55-0.45 1-1 1s-1-0.45-1-1v-7h2Z" fill="currentColor" opacity="0.6"/><circle cx="9" cy="8.5" r="0.6" fill="white" opacity="0.4"/></svg>`,
      'picaturi': `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;"><path d="M12 2s5 6.09 5 10a5 5 0 1 1-10 0c0-3.91 5-10 5-10Z" fill="currentColor" opacity="0.9"/></svg>`,
    };
    const svg = svgs[unit] || `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;"><circle cx="7" cy="8" r="3"/><path d="M17 8c0-1.66-1.34-3-3-3-1.65 0-3 1.34-3 3 0 1.66 1.35 3 3 3 1.66 0 3-1.34 3-3zM10 12H5c-2.76 0-5 2.24-5 5v7h20v-7c0-2.76-2.24-5-5-5h-5z"/></svg>`;
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  }
}
