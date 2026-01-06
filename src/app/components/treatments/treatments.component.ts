import { CommonModule } from '@angular/common';
import { Component, computed, signal, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TreatmentService } from '../../services/treatment.service';
import { StorageService } from '../../services/storage.service';
import { MedicineService } from '../../services/medicine.service';
import { ModalService } from '../../services/modal.service';
import { ToastService } from '../../services/toast.service';
import { Treatment, TreatmentDose, TreatmentStatus, TreatmentFrequency } from '../../models/treatment.model';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';

type TreatmentFormState = {
  condition: string;
  medicineName: string;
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
  imports: [CommonModule, FormsModule, RouterModule, Header, PageFooterComponent, ModalLayoutComponent],
  templateUrl: './treatments.component.html',
  styleUrls: ['./treatments.component.css']
})
export class TreatmentsComponent {
  treatmentService = inject(TreatmentService);
  storage = inject(StorageService);
  medicineService = inject(MedicineService);
  modal = inject(ModalService);
  toast = inject(ToastService);

  Math = Math;

  availableMedicines = computed(() => {
    return this.medicineService.getAll()().filter(m => m.status === 'active');
  });

  dosagePlaceholder = computed(() => {
    const unit = this.medicineUnit();
    if (!unit) return 'Ex: 5ml/zi, 1 comprimat/zi';
    switch (unit) {
      case 'ml':
        return 'Ex: 5ml/zi, 10ml';
      case 'comprimate':
        return 'Ex: 1 comprimat/zi, 2 comprimate';
      case 'capsule':
        return 'Ex: 1 capsulă/zi, 2 capsule';
      case 'plicuri':
        return 'Ex: 1 plic/zi, 2 plicuri';
      case 'doze':
        return 'Ex: 1 doză/zi, 2 doze';
      default:
        return 'Introducere dosajul';
    }
  });

  getMedicineStock(medicineName: string): { quantity: number; unit: string; initialQuantity: number } | null {
    const medicine = this.availableMedicines().find(m => m.name === medicineName);
    return medicine ? { quantity: medicine.quantity, unit: medicine.unit, initialQuantity: medicine.initialQuantity } : null;
  }

  private readonly defaultTreatmentForm: TreatmentFormState = {
    condition: '',
    medicineName: '',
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
    
    treatments.forEach(treatment => {
      const key = treatment.condition || 'Fără afecțiune specificată';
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
      treatments
    }));
  });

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
      this.conditionLocked.set(false);
    } else {
      this.editingTreatmentId.set(null);
      this.treatmentForm.set({ ...this.defaultTreatmentForm });
      this.conditionLocked.set(false);
    }
    this.showTreatmentModal.set(true);
  }

  openTreatmentModalWithCondition(condition: string) {
    this.editingTreatmentId.set(null);
    this.treatmentForm.set({ 
      ...this.defaultTreatmentForm,
      condition: condition === 'Fără afecțiune specificată' ? '' : condition
    });
    this.conditionLocked.set(true);
    this.showTreatmentModal.set(true);
  }

  closeTreatmentModal() {
    this.showTreatmentModal.set(false);
    this.editingTreatmentId.set(null);
    this.treatmentForm.set({ ...this.defaultTreatmentForm });
    this.conditionLocked.set(false);
    this.medicineUnit.set(null);
  }

  onMedicineSelected(medicineName: string) {
    const medicine = this.availableMedicines().find(m => m.name === medicineName);
    if (medicine) {
      // Convert medicine dosage (number) to string for treatment form
      this.treatmentForm.update(f => ({ ...f, dosage: medicine.dosage.toString() }));
      this.medicineUnit.set(medicine.unit);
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

    if (editingId) {
      this.treatmentService.updateTreatment(editingId, {
        condition: form.condition,
        medicineName: form.medicineName,
        dosage: form.dosage,
        frequency: form.frequency,
        startDate: form.startDate,
        durationDays: form.durationDays,
        notes: form.notes
      });
      this.toast.success('Tratament actualizat!');
    } else {
      this.treatmentService.addTreatment({
        childId: child.id,
        condition: form.condition,
        medicineName: form.medicineName,
        dosage: form.dosage,
        frequency: form.frequency,
        startDate: form.startDate,
        durationDays: form.durationDays,
        notes: form.notes,
        status: 'active'
      });
      this.toast.success('Tratament adăugat!');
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
    this.toast.success('Tratament șters!');
    this.showDeleteConfirm.set(false);
    this.treatmentToDelete.set(null);
  }

  cancelDelete() {
    this.showDeleteConfirm.set(false);
    this.treatmentToDelete.set(null);
  }

  updateTreatmentStatus(id: string, status: TreatmentStatus) {
    this.treatmentService.updateTreatment(id, { status });
    const statusLabels: Record<TreatmentStatus, string> = {
      'active': 'Activ',
      'completed': 'Finalizat',
      'paused': 'Pauzat',
      'cancelled': 'Anulat',
      'healed': 'Vindecată'
    };
    this.toast.success(`Tratament marcat ca ${statusLabels[status]}!`);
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

    const treatmentsInCondition = this.treatments().filter(t => (t.condition || 'Fără afecțiune specificată') === condition);
    treatmentsInCondition.forEach(t => {
      this.treatmentService.updateTreatment(t.id, { status: 'healed' });
    });
    this.toast.success(`Afecțiune "${condition}" marcată ca vindecată!`);
    this.cancelHealCondition();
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
      const medicine = this.availableMedicines().find(m => m.name === treatment.medicineName);
      if (medicine) {
        // Parse dosage to number (should be the numeric part)
        const dosageNumber = parseFloat(treatment.dosage) || 1;
        this.medicineService.updateMedicine(medicine.id, {
          ...medicine,
          quantity: Math.max(0, medicine.quantity - dosageNumber)
        });
      }
    }

    this.toast.success(form.skipped ? 'Doză marcată ca sărită!' : 'Doză înregistrată!');
    this.closeDoseModal();
  }

  getTreatmentDoses(treatmentId: string) {
    return computed(() => 
      this.treatmentService.getDosesByTreatment(treatmentId)()
        .sort((a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime())
    );
  }

  getFrequencyLabel(frequency: TreatmentFrequency): string {
    const labels: Record<TreatmentFrequency, string> = {
      'once': 'O singură dată',
      'daily': 'Zilnic',
      'twice-daily': '2x/zi',
      'three-times-daily': '3x/zi',
      'four-times-daily': '4x/zi',
      'every-6h': 'La 6 ore',
      'every-8h': 'La 8 ore',
      'every-12h': 'La 12 ore',
      'weekly': 'Săptămânal',
      'as-needed': 'La nevoie'
    };
    return labels[frequency];
  }

  getStatusLabel(status: TreatmentStatus): string {
    const labels: Record<TreatmentStatus, string> = {
      'active': 'Activ',
      'completed': 'Finalizat',
      'paused': 'Pauzat',
      'cancelled': 'Anulat',
      'healed': 'Vindecată'
    };
    return labels[status];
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
  
  get formDosage() { return this.treatmentForm().dosage; }
  set formDosage(value: string) { this.treatmentForm.update(f => ({ ...f, dosage: value })); }
  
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
}
