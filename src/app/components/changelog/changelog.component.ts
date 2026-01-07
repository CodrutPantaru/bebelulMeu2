import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ChangelogService } from '../../services/changelog.service';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';

@Component({
  selector: 'app-changelog',
  standalone: true,
  imports: [CommonModule, RouterModule, Header, PageFooterComponent],
  templateUrl: './changelog.component.html',
  styleUrls: ['./changelog.component.css']
})
export class ChangelogComponent {
  protected changelogService = inject(ChangelogService);
  changelog = this.changelogService.getChangelog();
  currentVersion = this.changelogService.getCurrentVersion();

  getIcon(section: string): string {
    const icons: Record<string, string> = {
      'features': '✨',
      'proFeatures': '⭐',
      'fixes': '🐛',
      'technical': '⚙️',
      'uiImprovements': '🎨',
      'components': '📦'
    };
    return icons[section] || '•';
  }

  getLabel(section: string): string {
    const labels: Record<string, string> = {
      'features': 'Noutăți',
      'proFeatures': 'Funcționalități Pro',
      'fixes': 'Corecții',
      'technical': 'Îmbunătățiri Tehnice',
      'uiImprovements': 'Îmbunătățiri Interfață',
      'components': 'Secțiuni Actualizate'
    };
    return labels[section] || section;
  }
}
