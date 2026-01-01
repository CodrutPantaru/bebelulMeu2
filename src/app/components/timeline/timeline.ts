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
  // Injectăm serviciile
  public vaccineService = inject(VaccineService);
  public storage = inject(StorageService);

  // --- STATE SIGNALS ---
  // ID-urile vaccinurilor bifate (încărcate din LocalStorage)
  doneIds = signal<string[]>(JSON.parse(localStorage.getItem('vaccines_done') || '[]'));
  
  // Starea pentru filtrul curent
  currentFilter = signal<'toate' | 'viitoare' | 'efectuate' | any>('toate');
  
  // Vaccinul selectat pentru a fi afișat în Popup
  selectedVaccine = signal<any | null>(null);

  // --- SWIPE LOGIC (Gesturi pentru Popup) ---
  touchStartY = 0;
  popupOffset = signal(0); // Cât de mult a fost tras popup-ul în jos

  constructor() {
    // Salvăm automat starea bifărilor când se schimbă doneIds
    effect(() => {
      localStorage.setItem('vaccines_done', JSON.stringify(this.doneIds()));
    });

    // Blocăm scroll-ul pe fundal (body) când popup-ul este deschis
    effect(() => {
      if (this.selectedVaccine()) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = 'auto';
      }
    });
  }

  // --- COMPUTED DATA ---
  // Această listă se recalculează automat la orice schimbare de filtru sau bifă
  displayList = computed(() => {
    const timeline = this.vaccineService.personalizedTimeline();
    const doneList = this.doneIds();
    const filter = this.currentFilter();

    // Mapăm lista brută pentru a adăuga proprietatea isDone
    const allWithStatus = timeline.map(v => ({
      ...v,
      isDone: doneList.includes(v.id)
    }));

    // Aplicăm filtrarea conform selecției de pe UI
    if (filter === 'viitoare') {
      return allWithStatus.filter(v => !v.isDone);
    }
    if (filter === 'efectuate') {
      return allWithStatus.filter(v => v.isDone);
    }
    
    return allWithStatus;
  });

  // --- METHODS ---
  // Bifează/Debifează un vaccin
  toggleDone(id: string, event: Event) {
    event.stopPropagation(); // Prevenim deschiderea popup-ului
    
    this.doneIds.update(ids => {
      if (ids.includes(id)) {
        return ids.filter(item => item !== id);
      } else {
        // Feedback haptic pentru mobil la bifare
        if ('vibrate' in navigator) navigator.vibrate(40);
        return [...ids, id];
      }
    });
  }

  // Programare automată în calendar
  scheduleReminder(item: any, event: Event) {
    event.stopPropagation();
    
    const babyName = this.storage.babyProfile()?.name || 'Bebeluș';
    const title = encodeURIComponent(`Vaccinare ${item.name} - ${babyName}`);
    const details = encodeURIComponent(`Programare pentru ${item.diseases}. Locație: ${item.location}`);
    
    // Generăm un link de Google Calendar ca fallback rapid
    const dateStr = item.dueDate.toISOString().replace(/-|:|\.\d\d\d/g, "");
    const googleCalendarUrl = `https://www.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&dates=${dateStr}/${dateStr}`;
    
    window.open(googleCalendarUrl, '_blank');
  }

  // --- GESTURE HANDLERS (Swipe to close) ---
  onTouchStart(e: TouchEvent) {
    this.touchStartY = e.touches[0].clientY;
  }

  onTouchMove(e: TouchEvent) {
    const currentY = e.touches[0].clientY;
    const deltaY = currentY - this.touchStartY;
    
    // Permitem tragerea doar în jos (deltaY > 0)
    if (deltaY > 0) {
      this.popupOffset.set(deltaY);
    }
  }

  onTouchEnd() {
    // Dacă s-a tras mai mult de 120px în jos, închidem popup-ul
    if (this.popupOffset() > 120) {
      this.selectedVaccine.set(null);
    }
    // Resetăm offset-ul (fie că se închide, fie că revine la loc cu animație)
    this.popupOffset.set(0);
  }
}