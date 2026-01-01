import { Component, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VaccineService } from '../../services/vaccine.service';
import { StorageService } from '../../services/storage.service';

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './timeline.component.html',
  styleUrls: ['./timeline.component.css']
})
export class TimelineComponent {
  public vaccineService = inject(VaccineService);
  public storage = inject(StorageService);

  doneIds = signal<string[]>(JSON.parse(localStorage.getItem('vaccines_done') || '[]'));
  currentFilter = signal<'toate' | 'viitoare' | 'efectuate' | any>('toate');
  selectedVaccine = signal<any | null>(null);

  touchStartY = 0;
  popupOffset = signal(0);

  constructor() {
    effect(() => {
      localStorage.setItem('vaccines_done', JSON.stringify(this.doneIds()));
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
    const doneList = this.doneIds();
    const filter = this.currentFilter();

    const allWithStatus = timeline.map(v => ({
      ...v,
      isDone: doneList.includes(v.id)
    }));

    if (filter === 'viitoare') {
      return allWithStatus.filter(v => !v.isDone);
    }
    if (filter === 'efectuate') {
      return allWithStatus.filter(v => v.isDone);
    }
    
    return allWithStatus;
  });

  toggleDone(id: string, event: Event) {
    event.stopPropagation();
    
    this.doneIds.update(ids => {
      if (ids.includes(id)) {
        return ids.filter(item => item !== id);
      } else {
        if ('vibrate' in navigator) navigator.vibrate(40);
        return [...ids, id];
      }
    });
  }

  scheduleReminder(item: any, event: Event) {
    event.stopPropagation();
    
    const babyName = this.storage.babyProfile()?.name || 'Bebeluș';
    const title = encodeURIComponent(`Vaccinare ${item.name} - ${babyName}`);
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
}
