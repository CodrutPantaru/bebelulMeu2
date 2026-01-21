import { Component, inject, signal, computed, effect, OnInit } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { VaccineService } from '../../services/vaccine.service';
import { StorageService } from '../../services/storage.service';
import { ModalService } from '../../services/modal.service';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';import { VaccineItem } from '../../models/vaccine-item.model';

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, Header, FormsModule, PageFooterComponent, ModalLayoutComponent],
  templateUrl: './timeline.component.html',
  styleUrls: ['./timeline.component.css']
})
export class TimelineComponent implements OnInit {
  public vaccineService = inject(VaccineService);
  public storage = inject(StorageService);
  public modal = inject(ModalService);
  private router = inject(Router);
  private translate = inject(TranslateService);
  private document = inject(DOCUMENT);

  // Map of childId -> array of vaccine ids marked done (scoped per user via StorageService)
  doneMap = this.storage.vaccineDoneMap;
  currentFilter = signal<'timeline.allVaccines' | 'timeline.upcoming' | 'timeline.completed' | string>('timeline.allVaccines');
  selectedVaccine = signal<any | null>(null);
  newVaccineName = signal('');
  newVaccineDate = signal('');
  newVaccineDiseases = signal('');
  newVaccineLocation = signal(this.translate.instant('timeline.location.familyDoctor'));
  
  isVaccineFormValid = computed(() => {
    return this.newVaccineName().trim().length > 0 && this.newVaccineDate().trim().length > 0;
  });
  
  showCalendarConfirm = signal(false);
  pendingCalendarItem = signal<any>(null);
  
  showDeleteConfirm = signal(false);
  pendingDeleteId = signal<string | null>(null);

  touchStartY = 0;
  popupOffset = signal(0);

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  activeVaccineCountryLabel(): string {
    const country = this.activeChild?.country || 'ro';
    const key = country === 'en' ? 'countries.en' : country === 'it' ? 'countries.it' : 'countries.ro';
    return this.translate.instant(key);
  }

  ngOnInit() {
    // If no active child, redirect to landing
    if (!this.storage.getActiveChild()) {
      this.router.navigate(['/'], { replaceUrl: true });
    }
  }

  constructor() {
    // Persist doneMap whenever it changes
    effect(() => {
      this.storage.saveVaccineDoneMap(this.doneMap());
    });

    effect(() => {
      if (this.selectedVaccine()) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = 'auto';
      }
    });
  }

  displayList = computed(() => {
    const timeline = this.vaccineService.personalizedTimeline();
    const activeChildId = this.storage.activeChildId();
    if (!activeChildId) return [];
    
    const optionalVaccines = this.vaccineService.getOptionalVaccinesSignal();
    const allVaccines = [...timeline, ...optionalVaccines];
    
    const doneList = this.doneMap()[activeChildId] || [];
    const filter = this.currentFilter();
    const now = new Date();

    const allWithStatus = allVaccines.map(v => {
      const daysUntil = Math.floor((v.dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return {
        ...v,
        isDone: doneList.includes(v.id),
        isUpcoming: !doneList.includes(v.id) && daysUntil >= 0 && daysUntil <= 30,
        daysUntil: daysUntil
      };
    });

    // Sort by due date
    const sorted = allWithStatus.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());

    if (filter === 'timeline.upcoming') {
      return sorted.filter(v => !v.isDone);
    }
    if (filter === 'timeline.completed') {
      return sorted.filter(v => v.isDone);
    }
    return sorted;
  });

  get activeChild() {
    return this.storage.getActiveChild();
  }


  // Computed list of done ids for the active child
  doneList = computed(() => {
    const activeChildId = this.storage.activeChildId();
    return activeChildId ? (this.doneMap()[activeChildId] || []) : [];
  });

  // Progress percent for UI
  progressPercent = computed(() => {
    const timeline = this.vaccineService.personalizedTimeline();
    const total = timeline.length || 1;
    return (this.doneList().length / total) * 100;
  });

  toggleDone(id: string, event: Event) {
    event.stopPropagation();
    const activeChildId = this.storage.activeChildId();
    if (!activeChildId) return;

    this.doneMap.update(map => {
      const list = map[activeChildId] ? [...map[activeChildId]] : [];
      const idx = list.indexOf(id);
      if (idx !== -1) {
        list.splice(idx, 1);
      } else {
        if ('vibrate' in navigator) navigator.vibrate(40);
        list.push(id);
      }
      return { ...map, [activeChildId]: list };
    });
  }

  scheduleReminder(item: any, event: Event) {
    event.stopPropagation();
    this.pendingCalendarItem.set(item);
    this.showCalendarConfirm.set(true);
  }

  confirmCalendarReminder() {
    const item = this.pendingCalendarItem();
    if (!item) return;
    
    const childName = this.activeChild?.name || this.translate.instant('timeline.baby');
    const title = encodeURIComponent(this.translate.instant('timeline.calendarTitle', { name: item.name, child: childName }));
    const details = encodeURIComponent(this.translate.instant('timeline.calendarDetails', { diseases: item.diseases, location: item.location }));
    const dateStr = item.dueDate.toISOString().replace(/-|:|\.\d\d\d/g, "");
    const googleCalendarUrl = `https://www.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&dates=${dateStr}/${dateStr}`;
    window.open(googleCalendarUrl, '_blank');
    
    this.showCalendarConfirm.set(false);
    this.pendingCalendarItem.set(null);
  }

  onDragStart(event: MouseEvent | TouchEvent) {
    // Only start drag from the handle area (top of popup)
    const target = event.target as HTMLElement;
    if (!target.closest('.w-12.h-1')) return; // Only drag from handle
    
    this.touchStartY = event instanceof MouseEvent ? event.clientY : event.touches[0].clientY;
    
    const onMove = (e: MouseEvent | TouchEvent) => {
      const currentY = e instanceof MouseEvent ? e.clientY : e.touches[0].clientY;
      const deltaY = currentY - this.touchStartY;
      
      if (deltaY > 0) {
        this.popupOffset.set(deltaY);
      }
    };
    
    const onEnd = () => {
      if (this.popupOffset() > 120) {
        this.selectedVaccine.set(null);
      }
      this.popupOffset.set(0);
      
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onEnd);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
    };
    
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd);
    document.addEventListener('touchmove', onMove);
    document.addEventListener('touchend', onEnd);
  }

  goBack() {
    this.router.navigate(['/'], { replaceUrl: true });
  }

  addOptionalVaccine() {
    const activeChildId = this.storage.activeChildId();
    if (!activeChildId || !this.newVaccineName() || !this.newVaccineDate()) {
      return;
    }

    const newVaccine: VaccineItem = {
      id: 'opt_' + Date.now(),
      childId: activeChildId,
      name: this.newVaccineName(),
      ageInMonths: 0,
      diseases: this.newVaccineDiseases() || this.translate.instant('timeline.optionalProtection'),
      administration: this.translate.instant('timeline.administrationType'),
      sideEffects: [this.translate.instant('timeline.defaultSideEffect')],
      location: this.newVaccineLocation(),
      painLevel: 4,
      dueDate: new Date(this.newVaccineDate()),
      isOptional: true
    };

    this.vaccineService.addOptionalVaccine(newVaccine);
    this.newVaccineName.set('');
    this.newVaccineDate.set('');
    this.newVaccineDiseases.set('');
    this.newVaccineLocation.set(this.translate.instant('timeline.location.familyDoctor'));
    this.modal.toggleAddVaccine();
  }

  deleteOptionalVaccine(vaccineId: string, event: Event) {
    event.stopPropagation();
    this.pendingDeleteId.set(vaccineId);
    this.showDeleteConfirm.set(true);
  }

  confirmDeleteVaccine() {
    const vaccineId = this.pendingDeleteId();
    const activeChildId = this.storage.activeChildId();
    if (!vaccineId || !activeChildId) return;
    
    this.vaccineService.removeOptionalVaccine(vaccineId, activeChildId);
    this.showDeleteConfirm.set(false);
    this.pendingDeleteId.set(null);
  }
}
