import { Injectable, inject } from '@angular/core';
import { StorageService } from './storage.service';
import { MeasurementService } from './measurement.service';
import { FeedingService } from './feeding.service';
import { DiaperService } from './diaper.service';
import { SleepService } from './sleep.service';
import { MedicineService } from './medicine.service';
import { DiversificareService } from './diversificare.service';
import { FormulaService } from './formula.service';
import { TeethingService } from './teething.service';
import { Child } from '../models/child.model';

@Injectable({ providedIn: 'root' })
export class DemoDataService {
  private storage = inject(StorageService);
  private measurementService = inject(MeasurementService);
  private feedingService = inject(FeedingService);
  private diaperService = inject(DiaperService);
  private sleepService = inject(SleepService);
  private medicineService = inject(MedicineService);
  private diversificareService = inject(DiversificareService);
  private formulaService = inject(FormulaService);
  private teethingService = inject(TeethingService);

  initializeDemoData(): void {
    // Creează un copil demo
    const demoChild = this.createDemoChild();
    
    // Setează copilul ca activ
    this.storage.setActiveChild(demoChild.id);
    
    // Adaugă date pentru toate funcționalitățile
    this.addDemoMeasurements(demoChild.id);
    this.addDemoFeeding(demoChild.id);
    this.addDemoDiapers(demoChild.id);
    this.addDemoSleep(demoChild.id);
    this.addDemoMedicine(demoChild.id);
    this.addDemoDiversificare(demoChild.id);
    this.addDemoFormula(demoChild.id);
    this.addDemoTeething(demoChild.id);

    console.log('✅ Date demo inițializate cu succes!');
  }

  private createDemoChild(): Child {
    // Copil de 8 luni (născut acum 8 luni)
    const birthDate = new Date();
    birthDate.setMonth(birthDate.getMonth() - 8);
    
    const child: Child = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2),
      name: 'Maria',
      birthDate: birthDate.toISOString().split('T')[0],
      sex: 'female',
      createdAt: new Date().toISOString(),
      lastModified: new Date().toISOString()
    };

    this.storage.addChild(child);
    return child;
  }

  private addDemoMeasurements(childId: string): void {
    const child = this.storage.getChild(childId);
    if (!child) return;
    
    const birthDate = new Date(child.birthDate);
    
    // Măsurători lunare pentru ultimele 8 luni
    const measurements = [
      { months: 0, type: 'weight' as const, value: 3.2 },
      { months: 0, type: 'height' as const, value: 49 },
      { months: 0, type: 'headCircumference' as const, value: 34 },
      { months: 1, type: 'weight' as const, value: 4.1 },
      { months: 1, type: 'height' as const, value: 53 },
      { months: 2, type: 'weight' as const, value: 5.2 },
      { months: 2, type: 'height' as const, value: 57 },
      { months: 3, type: 'weight' as const, value: 6.0 },
      { months: 3, type: 'height' as const, value: 60 },
      { months: 4, type: 'weight' as const, value: 6.7 },
      { months: 4, type: 'height' as const, value: 63 },
      { months: 5, type: 'weight' as const, value: 7.3 },
      { months: 5, type: 'height' as const, value: 65 },
      { months: 6, type: 'weight' as const, value: 7.8 },
      { months: 6, type: 'height' as const, value: 67 },
      { months: 7, type: 'weight' as const, value: 8.2 },
      { months: 7, type: 'height' as const, value: 68 },
      { months: 8, type: 'weight' as const, value: 8.6 },
      { months: 8, type: 'height' as const, value: 70 },
    ];

    measurements.forEach(m => {
      const date = new Date(birthDate);
      date.setMonth(date.getMonth() + m.months);
      
      this.measurementService.addMeasurement({
        childId,
        type: m.type,
        value: m.value,
        date: date,
        ageInMonths: m.months,
        notes: m.months === 0 ? 'La naștere' : `Control ${m.months} luni`
      });
    });
  }

  private addDemoFeeding(childId: string): void {
    const today = new Date();
    
    // Înregistrări de hrănire pentru ultimele 3 zile
    for (let day = 2; day >= 0; day--) {
      const date = new Date(today);
      date.setDate(date.getDate() - day);
      const dateStr = date.toISOString().split('T')[0];
      
      // 5 mese pe zi
      const meals = [
        { time: '07:30', amount: 180 },
        { time: '10:30', amount: 150 },
        { time: '13:00', amount: 200 },
        { time: '16:30', amount: 150 },
        { time: '19:30', amount: 180 },
      ];

      meals.forEach(meal => {
        this.feedingService.addFeeding({
          childId,
          timestamp: new Date(`${dateStr}T${meal.time}`).toISOString(),
          volumeMl: meal.amount,
          type: 'formula' as const,
          notes: day === 0 && meal.time === '07:30' ? 'Prima masă a zilei' : ''
        });
      });
    }
  }

  private addDemoDiapers(childId: string): void {
    const today = new Date();
    
    // Scutece pentru ultimele 2 zile
    for (let day = 1; day >= 0; day--) {
      const date = new Date(today);
      date.setDate(date.getDate() - day);
      
      const changes = [
        { time: '08:00', size: 'medium' as const, brand: 'pampers' as const, stock: 45, usage: 5 },
        { time: '10:30', size: 'medium' as const, brand: 'pampers' as const, stock: 45, usage: 5 },
        { time: '13:00', size: 'medium' as const, brand: 'pampers' as const, stock: 45, usage: 5 },
        { time: '15:30', size: 'medium' as const, brand: 'pampers' as const, stock: 45, usage: 5 },
        { time: '18:00', size: 'medium' as const, brand: 'pampers' as const, stock: 45, usage: 5 },
        { time: '21:00', size: 'medium' as const, brand: 'pampers' as const, stock: 45, usage: 5 },
      ];

      changes.forEach(change => {
        this.diaperService.addDiaper(childId, change.size, change.brand, change.stock, change.usage, '');
      });
    }
  }

  private addDemoSleep(childId: string): void {
    const today = new Date();
    
    // Înregistrări de somn pentru ultimele 5 zile
    for (let day = 4; day >= 0; day--) {
      const date = new Date(today);
      date.setDate(date.getDate() - day);
      const dateStr = date.toISOString().split('T')[0];
      
      // Somn nocturn + 2-3 somn de zi
      const sleeps = [
        { start: '21:30', end: '06:30', quality: 'good' as const, notes: 'Somn nocturn' },
        { start: '09:00', end: '10:30', quality: 'excellent' as const, notes: 'Somn dimineață' },
        { start: '14:00', end: '16:00', quality: 'good' as const, notes: 'Somn după-amiază' },
      ];

      sleeps.forEach(sleep => {
        this.sleepService.addSleep({
          childId,
          date: dateStr,
          startTime: sleep.start,
          endTime: sleep.end,
          quality: sleep.quality,
          notes: sleep.notes
        });
      });
    }
  }

  private addDemoMedicine(childId: string): void {
    // Medicament demo - FREE
    const medicineId = this.medicineService.addMedicine({
      name: 'Vitamina D3',
      producer: 'Generă',
      dosage: '400 IU',
      openedAt: new Date().toISOString(),
      shelfLifeDays: 1095,
      notes: 'O picătură pe zi',
      price: 0
    });
  }

  private addDemoDiversificare(childId: string): void {
    // Copilul are 8 luni, deci a început diversificarea
    const foods = [
      { name: 'Piure de morcovi', category: 'legume', stage: 'stage1' as const, notes: 'Fără probleme' },
      { name: 'Piure de cartofi', category: 'legume', stage: 'stage1' as const, notes: 'Acceptat bine' },
      { name: 'Mere coapte', category: 'fructe', stage: 'stage1' as const, notes: 'Îi place foarte mult' },
      { name: 'Piure de dovleac', category: 'legume', stage: 'stage1' as const, notes: 'Fără probleme' },
      { name: 'Banane', category: 'fructe', stage: 'stage1' as const, notes: 'Preferată' },
    ];

    foods.forEach(food => {
      this.diversificareService.addFood(childId, food.name, food.category, food.stage, [], food.notes);
    });
  }

  private addDemoFormula(childId: string): void {
    const today = new Date();
    
    // Stoc curent de lapte praf
    this.formulaService.addFormula({
      brand: 'Aptamil',
      variant: '2',
      doseMl: 240,
      stockCount: 45,
      avgDailyUsage: 5,
      lastRestockDate: new Date(today.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      notes: 'Comandă nouă în 2 săptămâni'
    });

    this.formulaService.addFormula({
      brand: 'Nutricia',
      variant: '2',
      doseMl: 240,
      stockCount: 30,
      avgDailyUsage: 5,
      lastRestockDate: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      notes: 'De rezervă'
    });
  }

  private addDemoTeething(childId: string): void {
    // Dinți la 8 luni (de obicei 4-6 dinți)
    const teeth = [
      { number: 8, name: 'Incisiv central inferior stâng' },
      { number: 9, name: 'Incisiv central inferior drept' },
      { number: 6, name: 'Incisiv central superior drept' },
      { number: 7, name: 'Incisiv central superior stâng' },
    ];

    teeth.forEach(tooth => {
      this.teethingService.toggleTooth(childId, tooth.number.toString(), 'Erupt normal');
    });
  }

  clearAllData(): void {
    // Șterge toate datele
    localStorage.clear();
    window.location.reload();
  }
}
