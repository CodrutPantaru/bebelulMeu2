import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ChangelogService } from '../../services/changelog.service';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';

@Component({
  selector: 'app-changelog',
  standalone: true,
  imports: [CommonModule, RouterModule, Header, PageFooterComponent, TranslateModule],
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
}
