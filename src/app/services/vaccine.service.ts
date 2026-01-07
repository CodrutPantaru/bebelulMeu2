import { Injectable, inject, computed, signal, effect } from '@angular/core';
import { StorageService } from './storage.service';
import { VaccineItem } from '../models/vaccine-item.model';
import { Child } from '../models/child.model';
import { UserScopedStorageService } from './user-scoped-storage.service';

@Injectable({
  providedIn: 'root'
})
export class VaccineService {
  private storage = inject(StorageService);
  private scopedStorage = inject(UserScopedStorageService);
  private optionalVaccinesVersion = signal(0);

  constructor() {
    effect(() => {
      this.scopedStorage.scope();
      this.optionalVaccinesVersion.update(v => v + 1);
    });
  }

  /**
   * Datele brute conform Calendarului Național de Vaccinare din România.
   * Am omis 'dueDate' aici deoarece este calculat dinamic în funcție de naștere.
   */
  private readonly rawSchedule: Omit<VaccineItem, 'dueDate' | 'childId'>[] = [
    { 
      id: 'v1', name: 'HepB (Hepatitic B)', ageInMonths: 0, 
      diseases: 'Hepatita B', administration: 'Injecție intramusculară', 
      sideEffects: ['Somnolență', 'Febră ușoară'], location: 'Maternitate', painLevel: 2 
    },
    { 
      id: 'v2', name: 'BCG (Tuberculoză)', ageInMonths: 0, 
      diseases: 'Tuberculoza (forme grave)', administration: 'Injecție intradermică (braț stâng)', 
      sideEffects: ['Mică ulcerație locală', 'Nodul'], location: 'Maternitate', painLevel: 3 
    },
    { 
      id: 'v3', name: 'Hexavalent 1 (DTPa-VPI-Hib-HepB)', ageInMonths: 2, 
      diseases: 'Difterie, Tetanos, Pertussis, Polio, Hib, HepB', administration: 'Injecție intramusculară (coapsă)', 
      sideEffects: ['Febră', 'Iritabilitate', 'Indurație locală'], location: 'Medic familie', painLevel: 5 
    },
    { 
      id: 'v4', name: 'Pneumococic 1', ageInMonths: 2, 
      diseases: 'Pneumonii, Otite, Meningite pneumococice', administration: 'Injecție intramusculară (coapsă)', 
      sideEffects: ['Scăderea poftei de mâncare', 'Febră'], location: 'Medic familie', painLevel: 5 
    },
    { 
      id: 'v5', name: 'Hexavalent 2', ageInMonths: 4, 
      diseases: 'Difterie, Tetanos, Pertussis, Polio, Hib, HepB', administration: 'Injecție intramusculară (coapsă)', 
      sideEffects: ['Febră', 'Roșeață locală'], location: 'Medic familie', painLevel: 5 
    },
    { 
      id: 'v6', name: 'Pneumococic 2', ageInMonths: 4, 
      diseases: 'Rapel pneumococic', administration: 'Injecție intramusculară', 
      sideEffects: ['Febră ușoară'], location: 'Medic familie', painLevel: 5 
    },
    { 
      id: 'v7', name: 'Hexavalent 3', ageInMonths: 11, 
      diseases: 'Rapel final hexavalent', administration: 'Injecție intramusculară', 
      sideEffects: ['Iritabilitate tranzitorie'], location: 'Medic familie', painLevel: 5 
    },
    { 
      id: 'v8', name: 'Pneumococic 3', ageInMonths: 11, 
      diseases: 'Rapel final pneumococic', administration: 'Injecție intramusculară', 
      sideEffects: ['Sensibilitate locală'], location: 'Medic familie', painLevel: 5 
    },
    { 
      id: 'v9', name: 'ROR 1 (Rujeolă-Oreion-Rubeolă)', ageInMonths: 12, 
      diseases: 'Rujeolă, Oreion, Rubeolă', administration: 'Injecție subcutanată (braț)', 
      sideEffects: ['Erupție ușoară după 5 zile', 'Febră'], location: 'Medic familie', painLevel: 4 
    },
    { 
      id: 'v10', name: 'DTPa 1 (Tetravalent)', ageInMonths: 60, 
      diseases: 'Difterie, Tetanos, Pertussis, Polio', administration: 'Injecție intramusculară', 
      sideEffects: ['Durere locală', 'Febră'], location: 'Medic familie', painLevel: 6 
    }
  ];

  /**
   * SIGNAL COMPUTED: Generează calendarul personalizat pentru copilul activ.
   * Se declanșează automat când se schimbă copilul activ sau lista de copii.
   */
  personalizedTimeline = computed(() => {
    const activeChild = this.storage.getActiveChild();
    if (!activeChild || !activeChild.birthDate) {
      return [];
    }
    const birthDate = new Date(activeChild.birthDate);
    return this.rawSchedule.map(vaccine => {
      const dueDate = new Date(birthDate);
      dueDate.setMonth(dueDate.getMonth() + vaccine.ageInMonths);
      return {
        ...vaccine,
        childId: activeChild.id,
        dueDate: dueDate
      } as VaccineItem;
    });
  });

  /**
   * Metodă utilitară pentru a verifica dacă un vaccin este "întârziat"
   */
  isOverdue(dueDate: Date, isDone: boolean): boolean {
    const today = new Date();
    return !isDone && dueDate < today;
  }

  /**
   * Get optional vaccines for a child (computed signal)
   */
  getOptionalVaccinesSignal = computed(() => {
    // Track version to trigger recomputation
    this.optionalVaccinesVersion();
    
    const activeChild = this.storage.getActiveChild();
    if (!activeChild) return [];
    
    try {
      const stored = localStorage.getItem('optional_vaccines');
      const storedScoped = this.scopedStorage.getItem('optional_vaccines');
      const payload = storedScoped || stored;
      if (!payload) return [];
      const allOptional: VaccineItem[] = JSON.parse(payload);
      return allOptional.filter(v => v.childId === activeChild.id).map(v => ({
        ...v,
        dueDate: new Date(v.dueDate)
      }));
    } catch {
      return [];
    }
  });

  /**
   * Get optional vaccines for a child
   */
  getOptionalVaccines(childId: string): VaccineItem[] {
    try {
      const storedScoped = this.scopedStorage.getItem('optional_vaccines');
      const stored = storedScoped || localStorage.getItem('optional_vaccines');
      if (!stored) return [];
      const allOptional: VaccineItem[] = JSON.parse(stored);
      return allOptional.filter(v => v.childId === childId).map(v => ({
        ...v,
        dueDate: new Date(v.dueDate)
      }));
    } catch {
      return [];
    }
  }

  /**
   * Add an optional vaccine
   */
  addOptionalVaccine(vaccine: VaccineItem): void {
    try {
      const stored = this.scopedStorage.getItem('optional_vaccines') || localStorage.getItem('optional_vaccines');
      const allOptional: VaccineItem[] = stored ? JSON.parse(stored) : [];
      allOptional.push(vaccine);
      this.scopedStorage.setItem('optional_vaccines', JSON.stringify(allOptional));
      // Trigger recomputation
      this.optionalVaccinesVersion.update(v => v + 1);
    } catch (e) {
      // Add failed
    }
  }

  /**
   * Remove an optional vaccine
   */
  removeOptionalVaccine(vaccineId: string, childId: string): void {
    try {
      const stored = this.scopedStorage.getItem('optional_vaccines') || localStorage.getItem('optional_vaccines');
      if (!stored) return;
      const allOptional: VaccineItem[] = JSON.parse(stored);
      const filtered = allOptional.filter(v => !(v.id === vaccineId && v.childId === childId));
      this.scopedStorage.setItem('optional_vaccines', JSON.stringify(filtered));
      // Trigger recomputation
      this.optionalVaccinesVersion.update(v => v + 1);
    } catch (e) {
      // Remove failed
    }
  }
}