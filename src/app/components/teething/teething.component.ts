import { Component, OnInit, computed, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { StorageService } from '../../services/storage.service';
import { TeethingService } from '../../services/teething.service';
import { Header } from '../header/header';
import { PRIMARY_TEETH, Tooth, ChildTooth } from '../../models/tooth.model';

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

  activeChild = computed(() => this.storage.getActiveChild());
  childTeeth = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.teethingService.getChildTeeth(child.id)();
  });

  allTeeth = PRIMARY_TEETH;
  
  selectedTooth = signal<Tooth | null>(null);
  editingNotes = signal(false);
  notes = signal('');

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
}
