import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

export interface ToolButtonConfig {
  id: string;
  title: string;
  icon: string;
  color: 'blue' | 'mint' | 'purple' | '#3A7BD5' | '#10B981' | '#8B5CF6'; // Support hex colors for flexibility
  isPro: boolean;
  action: () => void;
}

@Component({
  selector: 'app-tool-button',
  standalone: true,
  imports: [CommonModule],
  styles: [`
    .ribbon-wrap {
      position: relative;
    }

    .drawer-action {
      width: 100%;
      background: white;
      border: 1px solid rgba(226, 232, 240, 0.8);
      border-radius: 16px;
      padding: 16px 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
      font-weight: 600;
    }

    .drawer-action:hover {
      background: rgba(58, 123, 213, 0.04);
      border-color: rgba(58, 123, 213, 0.3);
      box-shadow: 0 4px 12px rgba(58, 123, 213, 0.12);
      transform: translateY(-2px);
    }

    .drawer-action:active {
      transform: translateY(0);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    }

    .locked {
      background: #f8fafc !important;
      border: 1px dashed #cbd5e1 !important;
      color: #94a3b8 !important;
      opacity: 0.7;
      cursor: not-allowed;
    }

    .locked:hover {
      background: #f8fafc !important;
      border-color: #cbd5e1 !important;
      transform: none !important;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06) !important;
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
        class="drawer-action"
        [class.locked]="config.isPro && !hasProAccess">
        <div [innerHTML]="getSafeIcon()"></div>
        <span class="text-[11px] font-semibold tracking-tight" [style]="{ color: getLabelColor() }">
          {{ config.title }}
        </span>
      </button>
      <span *ngIf="config.isPro && !hasProAccess" class="pro-ribbon">PRO</span>
    </div>
    
    <div class="relative" *ngIf="config.id.includes('delete')">
      <button (click)="config.action()"
        class="drawer-action"
        [class.locked]="config.isPro && !hasProAccess">
        <div [innerHTML]="getSafeIcon()"></div>
        <span class="text-[11px] font-semibold tracking-tight" [style]="{ color: getLabelColor() }">
          {{ config.title }}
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
                     this.config.id === 'diversificare' || this.config.id === 'vaccines' ? '0 0 512 512' :
                     this.config.id === 'treatments' ? '0 0 50.596 49.994' :
                     '0 0 256 256';
      
      const strokeAttrs = this.config.id === 'delete' || this.config.id === 'teething' 
        ? 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"'
        : 'fill="currentColor"';
      
      const iconColor = this.getLabelColor();
      svgContent = `<svg viewBox="${viewBox}" ${strokeAttrs} class="w-6 h-6" style="color: ${iconColor}">${svgContent}</svg>`;
    }
    return this.sanitizer.bypassSecurityTrustHtml(svgContent);
  }

  getIconColorClass(): string {
    // Support both named colors and hex colors
    if (this.config.color.startsWith('#')) {
      return `text-[${this.config.color}]`;
    }
    
    switch(this.config.color) {
      case 'mint':
      case '#10B981':
        return 'text-emerald-500';
      case 'purple':
      case '#8B5CF6':
        return 'text-violet-600';
      case 'blue':
      case '#3A7BD5':
      default:
        return 'text-[#3A7BD5]';
    }
  }

  getLabelColorClass(): string {
    // Support both named colors and hex colors for label text
    if (this.config.color.startsWith('#')) {
      return `text-[${this.config.color}]`;
    }
    
    switch(this.config.color) {
      case 'mint':
      case '#10B981':
        return 'text-emerald-700';
      case 'purple':
      case '#8B5CF6':
        return 'text-violet-700';
      case 'blue':
      case '#3A7BD5':
      default:
        return 'text-blue-800';
    }
  }

  getLabelColor(): string {
    // Return hex color directly for inline styles
    if (this.config.color.startsWith('#')) {
      return this.config.color;
    }
    
    switch(this.config.color) {
      case 'mint':
      case '#10B981':
        return '#059669'; // emerald-600
      case 'purple':
      case '#8B5CF6':
        return '#7c3aed'; // violet-600
      case 'blue':
      case '#3A7BD5':
      default:
        return '#1e40af'; // blue-800
    }
  }

  // Removed getColorClasses() and getTextClass() - no longer needed with unified design
}
