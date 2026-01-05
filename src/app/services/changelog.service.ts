import { Injectable } from '@angular/core';
import { signal } from '@angular/core';
import { APP_VERSION } from '../version';

export interface ChangelogEntry {
  version: string;
  date: string;
  features: string[];
  fixes: string[];
  technical: string[];
}

@Injectable({ providedIn: 'root' })
export class ChangelogService {
  private changelogData = signal<ChangelogEntry[]>([
    {
      version: '1.1.1',
      date: '2026-01-05',
      features: [
        'Drawer Persistence - Drawer-ul copilului rămâne deschis când revii din secțiuni (vaccinări, măsurători, etc.)',
      ],
      fixes: [
        'Îmbunătățiri UX pentru navigare',
        'Optimizări pentru flow-ul de utilizare'
      ],
      technical: []
    },
    {
      version: '1.1.0',
      date: '2026-01-05',
      features: [
        'PDF Export Page - Interfață completă pentru export rapoarte PDF cu preview pe desktop/tabletă',
        'Mobile Summary Cards - Afișare rezumat pe dispozitive mobile (măsurători, somn, mese, vaccinări)',
        'Desktop Full Preview - Preview complet cu tabele și detalii pe tabletă/desktop',
        'Dynamic Filters - Selectare perioadă și secțiuni de inclus în raport',
        'Export Statistics - Statistici calculate: greutate/zi, ore somn/noapte, mese în interval',
        'Print to PDF - Buton de export direct în PDF cu layout profesional'
      ],
      fixes: [
        'Îmbunătățiri de stabilitate în interfață',
        'Optimizări de performanță',
        'Corectări ale bug-urilor de afișare',
        'Fixes pentru date invalide'
      ],
      technical: []
    },
    {
      version: '1.0.0',
      date: '2025-12-01',
      features: [
        'Multi-child Support - Aplicație pentru gestionarea mai multor copii',
        'Measurements Tracking - Înregistrare greutate, înălțime, perimetru cap',
        'Sleep Tracking - Urmărire somn cu durata și calitate',
        'Feeding Log - Jurnal alimentație cu tip și volum',
        'Vaccine Schedule - Calendar vaccinări cu status',
        'Teething Tracker - Tracking dinți cu dată',
        'Development Milestones - Înregistrare etape dezvoltare',
        'Google Drive Sync - Sincronizare automată date',
        'Medicine Reminder - Notificări pentru medicamente',
        'Diaper Tracking - Jurnal scutece',
        'Formula Stock - Inventar lapte praf',
        'Diversification - Introducere alimente',
        'PWA Support - Aplicație instalabilă offline',
        'Dark Mode - Suport mod noapte',
        'Onboarding - Ghid configurare inițială',
        'Demo Mode - Date de demo pentru testare'
      ],
      fixes: [
        'Bug fixes și optimizări performance'
      ],
      technical: []
    }
  ]);

  getChangelog() {
    return this.changelogData();
  }

  getCurrentVersion(): string {
    return APP_VERSION;
  }

  getLatestChanges(): ChangelogEntry | null {
    const changelog = this.changelogData();
    return changelog.length > 0 ? changelog[0] : null;
  }
}
