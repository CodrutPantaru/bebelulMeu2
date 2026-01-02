import { Component, inject, signal, computed, effect, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { VaccineService } from '../../services/vaccine.service';
import { StorageService } from '../../services/storage.service';
import { Header } from '../header/header';

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [CommonModule, RouterModule, Header],
  templateUrl: './timeline.component.html',
  styleUrls: ['./timeline.component.css']
})
export class TimelineComponent implements OnInit {
  public vaccineService = inject(VaccineService);
  public storage = inject(StorageService);
  private router = inject(Router);

  // Map of childId -> array of vaccine ids marked done
  doneMap = signal<Record<string, string[]>>(JSON.parse(localStorage.getItem('vaccines_done_by_child') || '{}'));
  currentFilter = signal<'toate' | 'viitoare' | 'efectuate' | any>('toate');
  selectedVaccine = signal<any | null>(null);

  touchStartY = 0;
  popupOffset = signal(0);

  ngOnInit() {
    // If no active child, redirect to landing
    if (!this.storage.getActiveChild()) {
      this.router.navigate(['/']);
    }
  }

  constructor() {
    // Persist doneMap whenever it changes
    effect(() => {
      localStorage.setItem('vaccines_done_by_child', JSON.stringify(this.doneMap()));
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
    const doneList = activeChildId ? (this.doneMap()[activeChildId] || []) : [];
    const filter = this.currentFilter();
    const now = new Date();

    const allWithStatus = timeline.map(v => {
      const daysUntil = Math.floor((v.dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return {
        ...v,
        isDone: doneList.includes(v.id),
        isUpcoming: !doneList.includes(v.id) && daysUntil >= 0 && daysUntil <= 30,
        daysUntil: daysUntil
      };
    });

    if (filter === 'viitoare') {
      return allWithStatus.filter(v => !v.isDone);
    }
    if (filter === 'efectuate') {
      return allWithStatus.filter(v => v.isDone);
    }
    return allWithStatus;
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
    const childName = this.activeChild?.name || 'Bebeluș';
    const title = encodeURIComponent(`Vaccinare ${item.name} - ${childName}`);
    const details = encodeURIComponent(`Programare pentru ${item.diseases}. Locație: ${item.location}`);
    const dateStr = item.dueDate.toISOString().replace(/-|:|\.\d\d\d/g, "");
    const googleCalendarUrl = `https://www.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&dates=${dateStr}/${dateStr}`;
    window.open(googleCalendarUrl, '_blank');
  }

  onTouchStart(e: TouchEvent) {
    this.touchStartY = e.touches[0].clientY;
  }

  onTouchMove(e: TouchEvent) {
    const currentY = e.touches[0].clientY;
    const deltaY = currentY - this.touchStartY;
    
    if (deltaY > 0) {
      this.popupOffset.set(deltaY);
    }
  }

  onTouchEnd() {
    if (this.popupOffset() > 120) {
      this.selectedVaccine.set(null);
    }
    this.popupOffset.set(0);
  }

  goBack() {
    this.router.navigate(['/']);
  }
}
