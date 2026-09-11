import { Component, Input, Output, EventEmitter, inject, DOCUMENT } from '@angular/core';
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

    :host-context(.dark) .drawer-action {
      border: 1px solid rgba(71, 85, 105, 0.5);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    }

    .drawer-action:not([class*="from-"]) {
      background: linear-gradient(135deg, rgba(248, 250, 252, 0.6) 0%, rgba(241, 245, 249, 0.6) 100%);
    }

    :host-context(.dark) .drawer-action:not([class*="from-"]) {
      background: linear-gradient(135deg, rgba(51, 65, 85, 0.6) 0%, rgba(30, 41, 59, 0.6) 100%);
    }

    .locked {
      background: #e5e7eb !important;
      border: 1px dashed #cbd5e1 !important;
      color: #94a3b8 !important;
      opacity: 0.9;
      filter: grayscale(1) brightness(0.85);
      cursor: pointer;
    }

    :host-context(.dark) .locked {
      background: #1e293b !important;
      border: 1px dashed #475569 !important;
      color: #64748b !important;
      opacity: 0.7;
      filter: grayscale(1) brightness(0.9);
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
      <button (click)="!disabled && config.action()"
        [class]="'drawer-action bg-gradient-to-br transition-all ' + getColorClasses()"
        [class.locked]="config.isPro && !hasProAccess || disabled"
        [disabled]="disabled">
        <div [innerHTML]="getSafeIcon()"></div>
        <span class="text-[10px] font-black uppercase tracking-wide" [class]="getTextClass()">
          {{ config.title | translate}}
        </span>
      </button>
      <span *ngIf="config.isPro && !hasProAccess" class="pro-ribbon">PRO</span>
    </div>
    
    <div class="relative" *ngIf="config.id.includes('delete')">
      <button (click)="!disabled && config.action()"
        [class]="'drawer-action bg-gradient-to-br transition-all ' + getColorClasses()"
        [class.locked]="config.isPro && !hasProAccess || disabled"
        [disabled]="disabled">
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
  @Input() disabled = false;

  private document = inject(DOCUMENT);

  constructor(private sanitizer: DomSanitizer) {}

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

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
    } else {
      svgContent = this.addIconColorClass(svgContent);
    }
    return this.sanitizer.bypassSecurityTrustHtml(svgContent);
  }

  private addIconColorClass(svgContent: string): string {
    const colorClass = this.getIconColorClass();
    return svgContent.replace(/<svg(\s[^>]*)?>/, (tag) => {
      if (/class\s*=\s*"[^"]*"/.test(tag)) {
        return tag.replace(/class\s*=\s*"([^"]*)"/, `class="$1 ${colorClass}"`);
      }
      return tag.replace('<svg', `<svg class="${colorClass}"`);
    });
  }

  getIconColorClass(): string {
    const lightColorMap: Record<string, string> = {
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

    const darkColorMap: Record<string, string> = {
      'blue': 'text-blue-400',
      'purple': 'text-purple-400',
      'emerald': 'text-emerald-400',
      'amber': 'text-amber-400',
      'teal': 'text-teal-400',
      'yellow': 'text-yellow-400',
      'rose': 'text-rose-400',
      'pink': 'text-pink-400',
      'slate': 'text-slate-400',
      'green': 'text-green-400',
      'red': 'text-red-400'
    };

    const colorMap = this.isDarkMode ? darkColorMap : lightColorMap;
    return colorMap[this.config.color] || colorMap['blue'];
  }

  getColorClasses(): string {
    const lightColorMap: Record<string, string> = {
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

    const darkColorMap: Record<string, string> = {
      'blue': 'from-blue-500/30 to-blue-600/15 hover:from-blue-500/40 hover:to-blue-600/25',
      'purple': 'from-purple-500/30 to-purple-600/15 hover:from-purple-500/40 hover:to-purple-600/25',
      'emerald': 'from-emerald-500/30 to-emerald-600/15 hover:from-emerald-500/40 hover:to-emerald-600/25',
      'amber': 'from-amber-500/30 to-amber-600/15 hover:from-amber-500/40 hover:to-amber-600/25',
      'teal': 'from-teal-500/30 to-teal-600/15 hover:from-teal-500/40 hover:to-teal-600/25',
      'yellow': 'from-yellow-500/30 to-yellow-600/15 hover:from-yellow-500/40 hover:to-yellow-600/25',
      'rose': 'from-rose-500/30 to-rose-600/15 hover:from-rose-500/40 hover:to-rose-600/25',
      'pink': 'from-pink-500/30 to-pink-600/15 hover:from-pink-500/40 hover:to-pink-600/25',
      'slate': 'from-slate-500/30 to-slate-600/15 hover:from-slate-500/40 hover:to-slate-600/25',
      'green': 'from-green-500/30 to-green-600/15 hover:from-green-500/40 hover:to-green-600/25',
      'red': 'from-red-500/30 to-red-600/15 hover:from-red-500/40 hover:to-red-600/25'
    };

    const colorMap = this.isDarkMode ? darkColorMap : lightColorMap;
    return colorMap[this.config.color] || colorMap['blue'];
  }

  getTextClass(): string {
    const lightColorMap: Record<string, string> = {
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

    const darkColorMap: Record<string, string> = {
      'blue': 'text-blue-300',
      'purple': 'text-purple-300',
      'emerald': 'text-emerald-300',
      'amber': 'text-amber-300',
      'teal': 'text-teal-300',
      'yellow': 'text-yellow-300',
      'rose': 'text-rose-300',
      'pink': 'text-pink-300',
      'slate': 'text-slate-300',
      'green': 'text-green-300',
      'red': 'text-red-300'
    };

    const colorMap = this.isDarkMode ? darkColorMap : lightColorMap;
    return colorMap[this.config.color] || colorMap['blue'];
  }
}
