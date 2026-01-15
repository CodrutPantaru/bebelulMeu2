import { Injectable, inject } from '@angular/core';
import { signal } from '@angular/core';
import { Signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { APP_VERSION } from '../version';

export interface ChangelogEntry {
  version: string;
  date: string;
  featuresKeys: string[];
  proFeaturesKeys: string[];
  fixesKeys: string[];
  technicalKeys: string[];
  uiImprovementsKeys: string[];
  componentsKeys: string[];
}

@Injectable({ providedIn: 'root' })
export class ChangelogService {
  private http = inject(HttpClient);
  private changelogData = signal<ChangelogEntry[]>([]);
  private isLoaded = false;

  constructor() {
    this.loadChangelog();
  }

  private async loadChangelog() {
    try {
      const text = await fetch('/CHANGELOG.md').then(r => r.text());
      this.parseChangelog(text);
      this.isLoaded = true;
    } catch (error) {
      // Fallback to empty array
      this.changelogData.set([]);
    }
  }

  private parseChangelog(text: string) {
    const entries: ChangelogEntry[] = [];
    const versionBlocks = text.split(/## \[/g).filter(block => block.trim());

    for (const block of versionBlocks) {
      const lines = block.split('\n');
      const firstLine = lines[0];
      
      // Extract version and date: "1.2.0] - 2026-01-05"
      const versionMatch = firstLine.match(/^([\d.]+)\]\s*-\s*(\d{4}-\d{2}-\d{2})/);
      if (!versionMatch) continue;

      const version = versionMatch[1];
      const date = versionMatch[2];

      const entry: ChangelogEntry = {
        version,
        date,
        featuresKeys: [],
        proFeaturesKeys: [],
        fixesKeys: [],
        technicalKeys: [],
        uiImprovementsKeys: [],
        componentsKeys: []
      };

      let currentSection: keyof ChangelogEntry | null = null;

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        
        // Detect section headers; default unknown headings to features
        if (line.startsWith('###')) {
          if (line.startsWith('### Features') || line.startsWith('### New Features')) {
            currentSection = 'featuresKeys';
          } else if (line.startsWith('### Pro Features') || line.startsWith('### Pro')) {
            currentSection = 'proFeaturesKeys';
          } else if (line.startsWith('### Fixes') || line.startsWith('### Bug Fixes')) {
            currentSection = 'fixesKeys';
          } else if (line.startsWith('### Technical')) {
            currentSection = 'technicalKeys';
          } else if (line.startsWith('### UI/UX Improvements') || line.startsWith('### UI Improvements')) {
            currentSection = 'uiImprovementsKeys';
          } else if (line.startsWith('### Components Updated') || line.startsWith('### Components')) {
            currentSection = 'componentsKeys';
          } else {
            currentSection = 'featuresKeys';
          }
          continue;
        }

        if (line.startsWith('---') || line.startsWith('##')) {
          break; // End of this version block
        }

        if (line.startsWith('-') && currentSection) {
          // Extract bullet point content
          const content = line.substring(1).trim();
          if (content) {
            const section = entry[currentSection];
            if (Array.isArray(section)) {
              section.push(content);
            }
          }
        }
      }

      entries.push(entry);
    }

    this.changelogData.set(entries);
  }

  getChangelog(): Signal<ChangelogEntry[]> {
    return this.changelogData.asReadonly();
  }

  getCurrentVersion(): string {
    return APP_VERSION;
  }

  getLatestChanges(): ChangelogEntry | null {
    const changelog = this.changelogData();
    return changelog.length > 0 ? changelog[0] : null;
  }
}
