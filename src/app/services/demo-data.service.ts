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
import { VaccineService } from './vaccine.service';
import { DevelopmentService } from './development.service';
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
  private vaccineService = inject(VaccineService);
  private developmentService = inject(DevelopmentService);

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
    this.addDemoVaccines(demoChild.id);
    this.addDemoDevelopment(demoChild.id);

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
    
    // Măsurători lunare + o măsurătoare recentă intermediară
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
      { months: 8.5, type: 'weight' as const, value: 8.8 },
      { months: 8.5, type: 'height' as const, value: 71 },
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
    
    // Înregistrări de hrănire pentru ultimele 5 zile
    for (let day = 4; day >= 0; day--) {
      const date = new Date(today);
      date.setDate(date.getDate() - day);
      const dateStr = date.toISOString().split('T')[0];
      
      // 6 mese pe zi, cu variații de volum
      const meals = [
        { time: '07:10', amount: 170 },
        { time: '09:45', amount: 150 },
        { time: '12:30', amount: 210 },
        { time: '15:30', amount: 140 },
        { time: '18:20', amount: 180 },
        { time: '21:00', amount: 160 },
      ];

      meals.forEach(meal => {
        this.feedingService.addFeeding({
          childId,
          timestamp: new Date(`${dateStr}T${meal.time}`).toISOString(),
          volumeMl: meal.amount,
          type: 'formula' as const,
          notes: day === 0 && meal.time === '07:10' ? 'Prima masă a zilei' : ''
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

    // Curățăm eventuale intrări anterioare pentru copilul demo ca să vedem clar seed-ul nou
    const existing = this.sleepService.exportData();
    const kept = existing.filter(e => e.childId !== childId);
    this.sleepService.setFromDrive(kept);

    const nightVariants = [
      { start: '21:00', end: '06:30', quality: 'good' as const, notes: 'Somn nocturn' },
      { start: '21:25', end: '06:40', quality: 'excellent' as const, notes: 'Somn nocturn lung' },
      { start: '21:45', end: '06:10', quality: 'fair' as const, notes: 'Mică trezire la 3:00' }
    ];

    const napVariants = [
      [
        { start: '09:10', end: '10:20', quality: 'excellent' as const, notes: 'Somn dimineață' },
        { start: '13:40', end: '15:20', quality: 'good' as const, notes: 'Somn după-amiază' },
        { start: '17:35', end: '18:05', quality: 'fair' as const, notes: 'Pui de somn scurt' },
      ],
      [
        { start: '09:25', end: '10:05', quality: 'fair' as const, notes: 'Somn dimineață' },
        { start: '12:50', end: '14:40', quality: 'good' as const, notes: 'Somn după-amiază prelungit' },
        { start: '17:10', end: '17:55', quality: 'fair' as const, notes: 'Mic pui de somn' },
      ],
      [
        { start: '08:55', end: '10:05', quality: 'excellent' as const, notes: 'Somn devreme' },
        { start: '14:00', end: '15:15', quality: 'good' as const, notes: 'Somn după-amiază' },
        { start: '17:45', end: '18:20', quality: 'poor' as const, notes: 'Agitat dinți' },
      ],
    ];
    
    // Înregistrări de somn pentru ultimele 10 zile, cu variații zilnice
    for (let day = 9; day >= 0; day--) {
      const date = new Date(today);
      date.setDate(date.getDate() - day);
      const dateStr = date.toISOString().split('T')[0];

      const variant = day % nightVariants.length;
      const sleeps = [nightVariants[variant], ...napVariants[variant]];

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

  private addDemoVaccines(childId: string): void {
    // Marchează vaccinuri obligatorii făcute până la 8 luni
    const doneIds = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7'];
    try {
      const map = JSON.parse(localStorage.getItem('vaccines_done_by_child') || '{}');
      map[childId] = doneIds;
      localStorage.setItem('vaccines_done_by_child', JSON.stringify(map));
    } catch (err) {
      console.error('Nu am putut seta vaccinurile demo', err);
    }

    // Adaugă două vaccinuri opționale viitoare
    const now = new Date();
    const inOneMonth = new Date(now.getTime());
    inOneMonth.setMonth(inOneMonth.getMonth() + 1);
    const inTwoMonths = new Date(now.getTime());
    inTwoMonths.setMonth(inTwoMonths.getMonth() + 2);

    this.vaccineService.addOptionalVaccine({
      id: 'opt_rsv',
      childId,
      name: 'RSV (profilaxie)',
      ageInMonths: 9,
      diseases: 'Virus respirator sincițial',
      administration: 'Injecție',
      sideEffects: ['Roșeață locală'],
      location: 'Medic familie',
      painLevel: 3,
      dueDate: inOneMonth
    });

    this.vaccineService.addOptionalVaccine({
      id: 'opt_varicela',
      childId,
      name: 'Varicelă',
      ageInMonths: 10,
      diseases: 'Varicelă (vărsat de vânt)',
      administration: 'Injecție subcutanată',
      sideEffects: ['Erupție ușoară'],
      location: 'Medic familie',
      painLevel: 3,
      dueDate: inTwoMonths
    });
  }

  private addDemoDevelopment(childId: string): void {
    // Inițializează milestone-urile și marchează câteva atinse pentru un copil de ~8 luni
    this.developmentService.initializeChildMilestones(childId);
    const completed = ['mg_7_2', 'mf_7_2', 'lang_7_2', 'sc_7_2'];
    completed.forEach(id => this.developmentService.toggleMilestone(childId, id, 'Atins în perioada demo'));
  }

  clearAllData(): void {
    // Șterge toate datele
    localStorage.clear();
    window.location.reload();
  }
}
