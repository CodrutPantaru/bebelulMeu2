import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Header } from '../../components/header/header';
import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { SeoService } from '../../services/seo.service';

@Component({
  selector: 'app-editorial-policy',
  standalone: true,
  imports: [CommonModule, RouterModule, Header, PageFooterComponent],
  templateUrl: './editorial-policy.component.html',
  styleUrl: './editorial-policy.component.css',
})
export class EditorialPolicyComponent {
  private seo = inject(SeoService);

  constructor() {
    this.seo.updateMetaTags({
      title: 'Politica editoriala - Bebelul Meu',
      description:
        'Cum sunt scrise, revizuite si actualizate articolele medicale si educationale din Bebelul Meu.',
      keywords: 'politica editoriala, surse medicale, bebelul meu, articole medicale',
      type: 'article',
      url: '/politica-editoriala/',
    });

    this.seo.addStructuredData(
      {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'Politica editoriala - Bebelul Meu',
        url: 'https://bebelulmeu.ro/politica-editoriala/',
        description:
          'Metodologia editoriala si criteriile de actualizare pentru continutul educational din Bebelul Meu.',
      },
      'editorial-policy'
    );
  }
}
