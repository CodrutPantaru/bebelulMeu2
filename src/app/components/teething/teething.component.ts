import { Component, OnInit, computed, signal, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { StorageService } from '../../services/storage.service';
import { TeethingService } from '../../services/teething.service';
import { Header } from '../header/header';
import { PRIMARY_TEETH, Tooth, ChildTooth } from '../../models/tooth.model';
import { buildAffiliateLink } from '../../config/affiliate.config';

@Component({
  selector: 'app-teething',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header],
  templateUrl: './teething.component.html',
  styleUrl: './teething.component.css'
})
export class TeethingComponent implements OnInit {
  private storage = inject(StorageService);
  private teethingService = inject(TeethingService);
  private router = inject(Router);
  private readonly calendarStateKey = 'teething_calendar_collapsed';
  private readonly lastToothKey = 'teething_last_tooth';

  activeChild = computed(() => this.storage.getActiveChild());
  childTeeth = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.teethingService.getChildTeeth(child.id)();
  });

  allTeeth = PRIMARY_TEETH;
  
  selectedTooth = signal<Tooth | null>(null);
  selectedToothId = signal<string | null>(null);
  editingNotes = signal(false);
  notes = signal('');

  childAgeMonths = computed(() => {
    const child = this.activeChild();
    if (!child) return null;
    const birth = new Date(child.birthDate);
    const now = new Date();
    const diffMonths = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));
    return diffMonths;
  });

  teethTimeline = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    const age = this.childAgeMonths() ?? 0;
    const birth = new Date(child.birthDate);
    const items = this.allTeeth.map(tooth => {
      const record = this.getToothRecord(tooth.id);
      const expectedDate = this.addMonths(birth, tooth.typicalAgeMonths);
      const delta = age - tooth.typicalAgeMonths;
      const status = record?.isEmerged
        ? 'done'
        : delta >= 2
          ? 'late'
          : delta >= -2
            ? 'soon'
            : 'upcoming';
      return {
        tooth,
        status,
        expectedDate,
        emergedAt: record?.emergedAt,
        notes: record?.notes
      };
    });
    return items.sort((a, b) => a.tooth.typicalAgeMonths - b.tooth.typicalAgeMonths);
  });

  recommendedProducts = computed(() => {
    const age = this.childAgeMonths() ?? 0;
    const upcoming = this.teethTimeline().find(t => t.status !== 'done');
    const isMolars = upcoming?.tooth.type === 'molar';
    const queries = [
      {
        title: 'Gel gingival calmant',
        desc: 'Pentru pusee dureroase și iritații',
        q: 'gel gingival bebe calmant',
        icon: 'gel'
      },
      {
        title: isMolars ? 'Inel răcoritor molari' : 'Inel răcoritor dentiție',
        desc: 'Se răcește la frigider, masaj pe gingii',
        q: isMolars ? 'inel dentitie racoritor molari' : 'inel dentitie racoritor bebe',
        icon: 'ring'
      },
      {
        title: age >= 12 ? 'Periuță silicon pe deget' : 'Șervețele gingii bebe',
        desc: age >= 12 ? 'Curățare blândă după erupție' : 'Curățare delicată înainte de periaj',
        q: age >= 12 ? 'periuta silicon bebelusi deget' : 'servetele calmare gingii bebe',
        icon: age >= 12 ? 'brush' : 'wipe'
      }
    ];

    return queries.map(item => ({
      title: item.title,
      subtitle: item.desc,
      link: buildAffiliateLink(item.q),
      icon: item.icon
    }));
  });

  expandedToothId = signal<string | null>(null);
  calendarCollapsed = signal<boolean>(false);

  constructor() {
    const stored = localStorage.getItem(this.calendarStateKey);
    if (stored !== null) {
      this.calendarCollapsed.set(stored === 'true');
    }
    const storedTooth = localStorage.getItem(this.lastToothKey);
    if (storedTooth) {
      this.expandedToothId.set(storedTooth);
      this.selectedToothId.set(storedTooth);
    }
    effect(() => {
      localStorage.setItem(this.calendarStateKey, String(this.calendarCollapsed()));
    });
    effect(() => {
      const tooth = this.expandedToothId();
      if (tooth) {
        localStorage.setItem(this.lastToothKey, tooth);
      } else {
        localStorage.removeItem(this.lastToothKey);
      }
    });
  }

  progress = computed(() => {
    const child = this.activeChild();
    if (!child) return { emerged: 0, total: 20, percentage: 0 };
    return this.teethingService.getTeethProgress(child.id);
  });

  ngOnInit(): void {
    if (!this.activeChild()) {
      this.router.navigate(['/']);
    }
  }

  getUpperTeeth(): Tooth[] {
    return this.allTeeth.filter(t => t.position === 'upper');
  }

  getLowerTeeth(): Tooth[] {
    return this.allTeeth.filter(t => t.position === 'lower');
  }

  getToothRecord(toothId: string): ChildTooth | undefined {
    const child = this.activeChild();
    if (!child) return undefined;
    return this.teethingService.getChildToothRecord(child.id, toothId);
  }

  getToothStatus(toothId: string): 'done' | 'soon' | 'late' | 'upcoming' | undefined {
    return this.teethTimeline().find(t => t.tooth.id === toothId)?.status as any;
  }

  isToothEmerged(toothId: string): boolean {
    const record = this.getToothRecord(toothId);
    return record?.isEmerged ?? false;
  }

  toggleTooth(tooth: Tooth): void {
    const child = this.activeChild();
    if (!child) return;
    
    this.teethingService.toggleTooth(child.id, tooth.id);
  }

  openToothDetails(tooth: Tooth): void {
    this.selectedTooth.set(tooth);
    const record = this.getToothRecord(tooth.id);
    this.notes.set(record?.notes ?? '');
    this.editingNotes.set(false);
  }

  closeToothDetails(): void {
    this.selectedTooth.set(null);
    this.editingNotes.set(false);
    this.notes.set('');
  }

  saveNotes(): void {
    const child = this.activeChild();
    const tooth = this.selectedTooth();
    if (!child || !tooth) return;

    this.teethingService.updateNotes(child.id, tooth.id, this.notes());
    this.editingNotes.set(false);
  }

  getToothColor(tooth: Tooth): string {
    const emerged = this.isToothEmerged(tooth.id);
    if (emerged) return 'bg-gradient-to-br from-white to-blue-100 border-blue-300';
    return 'bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200';
  }

  getToothIcon(tooth: Tooth): string {
    // Return tooth type identifier for SVG rendering
    switch (tooth.type) {
      case 'incisor': 
        return tooth.position === 'upper' ? 'incisor-upper' : 'incisor-lower';
      case 'canine': 
        return 'canine';
      case 'molar': 
        return 'molar';
      default: 
        return 'tooth';
    }
  }

  getToothDescription(tooth: Tooth): string {
    const sideText = tooth.side === 'right' ? 'Partea dreaptă' : 'Partea stângă';
    const positionText = tooth.position === 'upper' ? 'sus' : 'jos';
    
    switch (tooth.type) {
      case 'incisor':
        return `Dinte din față pentru tăiat • ${sideText} ${positionText}`;
      case 'canine':
        return `Dinte ascuțit pentru rupt • ${sideText} ${positionText}`;
      case 'molar':
        return `Dinte din spate pentru mestecat • ${sideText} ${positionText}`;
      default:
        return `${sideText} ${positionText}`;
    }
  }

  formatMonth(date: Date): string {
    return date.toLocaleDateString('ro-RO', { month: 'long', year: 'numeric' });
  }

  private addMonths(date: Date, months: number): Date {
    const d = new Date(date);
    d.setMonth(d.getMonth() + months);
    return d;
  }

  toggleCalendarSection() {
    this.calendarCollapsed.update(v => !v);
    if (this.calendarCollapsed()) {
      this.expandedToothId.set(null);
      this.selectedToothId.set(null);
    }
  }

  toggleAccordion(toothId: string) {
    this.expandedToothId.update(current => {
      const next = current === toothId ? null : toothId;
      this.selectedToothId.set(next);
      return next;
    });
  }

  openToothModal(tooth: Tooth) {
    this.calendarCollapsed.set(false);
    this.expandedToothId.set(tooth.id);
    this.selectedToothId.set(tooth.id);
    this.openToothDetails(tooth);
  }
}
