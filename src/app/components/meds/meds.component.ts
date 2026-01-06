import { CommonModule } from '@angular/common';
import { Component, computed, signal, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MedicineService } from '../../services/medicine.service';
import { ModalService } from '../../services/modal.service';
import { Medicine } from '../../models/medicine.model';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalFooterComponent } from '../modal-footer/modal-footer.component';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';

type FormState = {
  name: string;
  producer: string;
  dosage: number;
  openedAt: string;
  shelfLifeDays: number;
  quantity: number;
  unit: 'ml' | 'comprimate' | 'capsule' | 'plicuri' | 'doze';
  notes: string;
};

@Component({
  selector: 'app-meds',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, PageFooterComponent, ModalLayoutComponent],
  templateUrl: './meds.component.html',
  styleUrls: ['./meds.component.css']
})
export class MedsComponent {
  private meds = inject(MedicineService);
  modal = inject(ModalService);

  private readonly defaultForm: FormState = {
    name: '',
    producer: '',
    dosage: 0,
    openedAt: new Date().toISOString().split('T')[0],
    shelfLifeDays: 30,
    quantity: 100,
    unit: 'ml',
    notes: ''
  };
  editingId = signal<string | null>(null);
  form = signal<FormState>({ ...this.defaultForm });

  isFormValid = computed(() => {
    const f = this.form();
    return f.name.trim().length > 0 && f.shelfLifeDays > 0;
  });

  dosagePlaceholder = computed(() => {
    const unit = this.form().unit;
    switch (unit) {
      case 'ml':
        return 'Ex: 5, 10';
      case 'comprimate':
        return 'Ex: 1, 2';
      case 'capsule':
        return 'Ex: 1, 2';
      case 'plicuri':
        return 'Ex: 1, 2';
      case 'doze':
        return 'Ex: 1, 2';
      default:
        return 'Introducere doza';
    }
  });

  allMeds = this.meds.getAll();

  sortedMeds = computed(() => {
    return [...this.allMeds()]
      .map(m => ({ ...m, expiresIn: this.meds.expiresInDays(m) }))
      .sort((a, b) => {
        // expired first, then soon, then others, then name
        if (a.expiresIn < 0 && b.expiresIn >= 0) return -1;
        if (b.expiresIn < 0 && a.expiresIn >= 0) return 1;
        return a.expiresIn - b.expiresIn || a.name.localeCompare(b.name);
      });
  });

  onFormChange<K extends keyof FormState>(key: K, value: any) {
    this.form.update(f => ({ ...f, [key]: value }));
  }

  toggleForm(editMed?: Medicine) {
    if (editMed) {
      this.editingId.set(editMed.id);
      this.form.set({
        name: editMed.name,
        producer: editMed.producer,
        dosage: editMed.dosage,
        openedAt: editMed.openedAt.split('T')[0],
        shelfLifeDays: editMed.shelfLifeDays,
        quantity: editMed.quantity,
        unit: editMed.unit,
        notes: editMed.notes || ''
      });
      this.modal.openAddMedicine();
    } else {
      this.editingId.set(null);
      this.form.set({ ...this.defaultForm, openedAt: new Date().toISOString().split('T')[0] });
      this.modal.toggleAddMedicine();
    }
  }

  save() {
    const f = this.form();
    if (!f.name) return;

    if (this.editingId()) {
      this.meds.updateMedicine(this.editingId()!, {
        name: f.name,
        producer: f.producer,
        dosage: f.dosage,
        openedAt: f.openedAt,
        shelfLifeDays: Number(f.shelfLifeDays),
        quantity: Number(f.quantity),
        initialQuantity: Number(f.quantity),
        unit: f.unit,
        notes: f.notes,
        price: 0
      });
    } else {
      this.meds.addMedicine({
        name: f.name,
        producer: f.producer,
        dosage: f.dosage,
        openedAt: f.openedAt,
        shelfLifeDays: Number(f.shelfLifeDays),
        quantity: Number(f.quantity),
        initialQuantity: Number(f.quantity),
        unit: f.unit,
        notes: f.notes,
        price: 0
      });
    }

    this.modal.closeAddMedicine();
    this.editingId.set(null);
    this.form.set({ ...this.defaultForm, openedAt: new Date().toISOString().split('T')[0] });
  }

  markExpired(id: string) {
    this.meds.setStatus(id, 'expired');
  }

  markDiscarded(id: string) {
    this.meds.setStatus(id, 'discarded');
  }

  delete(id: string) {
    this.meds.deleteMedicine(id);
  }

  statusLabel(m: Medicine) {
    if (m.status === 'discarded') return 'Aruncat';
    if (m.status === 'expired') return 'Expirat';
    return 'Activ';
  }

  badgeClass(days: number, status: string) {
    if (status === 'discarded') return 'badge bg-slate-200 text-slate-600';
    if (status === 'expired' || days < 0) return 'badge bg-red-100 text-red-700 border border-red-200';
    if (days <= 3) return 'badge bg-orange-100 text-orange-700 border border-orange-200';
    if (days <= 7) return 'badge bg-amber-100 text-amber-700 border border-amber-200';
    return 'badge bg-emerald-100 text-emerald-700 border border-emerald-200';
  }

  badgeText(days: number, status: string) {
    if (status === 'discarded') return 'Aruncat';
    if (status === 'expired' || days < 0) return 'Expirat';
    if (days === 0) return 'Expiră azi';
    if (days === 1) return 'Expiră mâine';
    return `În ${days} zile`;
  }
}
