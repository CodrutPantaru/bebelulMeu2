import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { TranslateModule } from '@ngx-translate/core';

export interface ToolButtonConfig {
  id: string;
  title: string;
  icon: string;
  color: 'blue' | 'purple' | 'emerald' | 'amber' | 'teal' | 'yellow' | 'rose' | 'pink' | 'slate' | 'green' | 'red';
  isPro: boolean;
  action: () => void;
}

@Component({
  selector: 'app-tool-button',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  styles: [`
    .ribbon-wrap {
      position: relative;
    }

    .drawer-action {
      width: 100%;
      border: 1px solid rgba(226, 232, 240, 0.7);
      border-radius: 20px;
      padding: 14px 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      transition: all 0.2s ease;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
      font-weight: 900;
    }

    .drawer-action:not([class*="from-"]) {
      background: linear-gradient(135deg, rgba(248, 250, 252, 0.6) 0%, rgba(241, 245, 249, 0.6) 100%);
    }

    .locked {
      background: #e5e7eb !important;
      border: 1px dashed #cbd5e1 !important;
      color: #94a3b8 !important;
      opacity: 0.9;
      filter: grayscale(1) brightness(0.85);
      cursor: pointer;
    }

    .pro-ribbon {
      position: absolute;
      top: 2px;
      right: 2px;
      background: linear-gradient(135deg, #7c2d12 0%, #b91c1c 50%, #7c2d12 100%);
      color: #fef3c7;
      font-weight: 900;
      letter-spacing: 0.1em;
      text-align: center;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 9px;
      box-shadow: 
        0 8px 16px rgba(185, 28, 28, 0.4),
        inset 0 1px 0 rgba(255, 255, 255, 0.2),
        inset 0 -1px 0 rgba(0, 0, 0, 0.3);
      pointer-events: none;
      z-index: 3;
      border: 1px solid rgba(255, 255, 255, 0.15);
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
      animation: badgeGlow 2.5s ease-in-out infinite;
    }

    @keyframes badgeGlow {
      0%, 100% {
        box-shadow: 
          0 8px 16px rgba(185, 28, 28, 0.4),
          inset 0 1px 0 rgba(255, 255, 255, 0.2),
          inset 0 -1px 0 rgba(0, 0, 0, 0.3);
      }
      50% {
        box-shadow: 
          0 8px 20px rgba(185, 28, 28, 0.6),
          inset 0 1px 0 rgba(255, 255, 255, 0.3),
          inset 0 -1px 0 rgba(0, 0, 0, 0.3);
      }
    }
  `],
  template: `
    <div class="relative ribbon-wrap" *ngIf="!config.id.includes('delete')">
      <button (click)="config.action()"
        [class]="'drawer-action bg-gradient-to-br transition-all ' + getColorClasses()"
        [class.locked]="config.isPro && !hasProAccess">
        <div [innerHTML]="getSafeIcon()"></div>
        <span class="text-[10px] font-black uppercase tracking-wide" [class]="getTextClass()">
          {{ config.title | translate}}
        </span>
      </button>
      <span *ngIf="config.isPro && !hasProAccess" class="pro-ribbon">PRO</span>
    </div>
    
    <div class="relative" *ngIf="config.id.includes('delete')">
      <button (click)="config.action()"
        [class]="'drawer-action bg-gradient-to-br transition-all ' + getColorClasses()"
        [class.locked]="config.isPro && !hasProAccess">
        <div [innerHTML]="getSafeIcon()"></div>
        <span class="text-[10px] font-black uppercase tracking-wide" [class]="getTextClass()">
          {{ config.title | translate }}
        </span>
      </button>
    </div>
  `
})
export class ToolButtonComponent {
  @Input() config!: ToolButtonConfig;
  @Input() hasProAccess = false;

  constructor(private sanitizer: DomSanitizer) {}

  getSafeIcon(): SafeHtml {
    // Wrap icon path in complete SVG if not already wrapped
    let svgContent = this.config.icon;
    if (!svgContent.includes('<svg')) {
      // Determine viewBox based on button type
      const viewBox = this.config.id === 'delete' ? '0 0 24 24' : 
                     this.config.id === 'sleep' ? '0 0 64 64' :
                     this.config.id === 'feeding' ? '0 0 64 64' :
                     this.config.id === 'teething' ? '0 0 24 24' :
                     this.config.id === 'temperature' ? '8 4758 12 20' :
                     this.config.id === 'diversificare' || this.config.id === 'vaccines' ? '0 0 512 512' :
                     this.config.id === 'treatments' ? '0 0 50.596 49.994' :
                     '0 0 256 256';
      
      const strokeAttrs = this.config.id === 'delete' || this.config.id === 'teething' 
        ? 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"'
        : 'fill="currentColor"';
      
      svgContent = `<svg viewBox="${viewBox}" ${strokeAttrs} class="w-6 h-6 ${this.getIconColorClass()}">${svgContent}</svg>`;
    }
    return this.sanitizer.bypassSecurityTrustHtml(svgContent);
  }

  getIconColorClass(): string {
    const colorMap: Record<string, string> = {
      'blue': 'text-blue-600',
      'purple': 'text-purple-600',
      'emerald': 'text-emerald-600',
      'amber': 'text-amber-600',
      'teal': 'text-teal-600',
      'yellow': 'text-yellow-600',
      'rose': 'text-rose-600',
      'pink': 'text-pink-600',
      'slate': 'text-slate-600',
      'green': 'text-green-600',
      'red': 'text-red-600'
    };
    return colorMap[this.config.color] || colorMap['blue'];
  }

  getColorClasses(): string {
    const colorMap: Record<string, string> = {
      'blue': 'from-blue-500/20 to-blue-600/10 hover:from-blue-500/30 hover:to-blue-600/20',
      'purple': 'from-purple-500/20 to-purple-600/10 hover:from-purple-500/30 hover:to-purple-600/20',
      'emerald': 'from-emerald-500/20 to-emerald-600/10 hover:from-emerald-500/30 hover:to-emerald-600/20',
      'amber': 'from-amber-500/20 to-amber-600/10 hover:from-amber-500/30 hover:to-amber-600/20',
      'teal': 'from-teal-500/20 to-teal-600/10 hover:from-teal-500/30 hover:to-teal-600/20',
      'yellow': 'from-yellow-500/20 to-yellow-600/10 hover:from-yellow-500/30 hover:to-yellow-600/20',
      'rose': 'from-rose-500/20 to-rose-600/10 hover:from-rose-500/30 hover:to-rose-600/20',
      'pink': 'from-pink-500/20 to-pink-600/10 hover:from-pink-500/30 hover:to-pink-600/20',
      'slate': 'from-slate-500/20 to-slate-600/10 hover:from-slate-500/30 hover:to-slate-600/20',
      'green': 'from-green-500/20 to-green-600/10 hover:from-green-500/30 hover:to-green-600/20',
      'red': 'from-red-500/20 to-red-600/10 hover:from-red-500/30 hover:to-red-600/20'
    };
    return colorMap[this.config.color] || colorMap['blue'];
  }

  getTextClass(): string {
    const colorMap: Record<string, string> = {
      'blue': 'text-blue-800',
      'purple': 'text-purple-800',
      'emerald': 'text-emerald-800',
      'amber': 'text-amber-800',
      'teal': 'text-teal-800',
      'yellow': 'text-yellow-800',
      'rose': 'text-rose-800',
      'pink': 'text-pink-800',
      'slate': 'text-slate-800',
      'green': 'text-green-800',
      'red': 'text-red-800'
    };
    return colorMap[this.config.color] || colorMap['blue'];
  }
}
