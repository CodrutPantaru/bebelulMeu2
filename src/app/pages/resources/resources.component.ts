import { Component, inject, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ArticleService } from '../../services/article.service';
import { SeoService } from '../../services/seo.service';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';

@Component({
  selector: 'app-resources',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, Header, PageFooterComponent],
  templateUrl: './resources.component.html',
  styleUrl: './resources.component.css'
})
export class ResourcesComponent {
  articleService = inject(ArticleService); // Made public for template access
  private router = inject(Router);
  private seo = inject(SeoService);
  private translate = inject(TranslateService);

  searchQuery = signal('');

  articles = computed(() => {
    const query = this.searchQuery();

    let filtered = this.articleService.allArticles();

    if (query) {
      filtered = this.articleService.searchArticles(query);
    }

    return filtered;
  });

  topicHubs = this.articleService.topicHubs;

  constructor() {
    this.seo.updateMetaTags({
      title: this.translate.instant('resources.seo.title'),
      description: this.translate.instant('resources.seo.description'),
      keywords: this.translate.instant('resources.seo.keywords'),
      author: this.translate.instant('resources.seo.author'),
      type: 'website'
    });
    this.seo.addStructuredData(
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: this.translate.instant('resources.seo.title'),
        url: 'https://bebelulmeu.ro/h',
        description: this.translate.instant('resources.seo.description')
      },
      'resources-page'
    );

    effect(() => {
      const articles = this.articles();
      this.seo.addStructuredData(
        {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          itemListElement: articles.map((article, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: `https://bebelulmeu.ro/p/${this.articleService.getArticleUrlSlug(article)}`,
            name: article.title
          }))
        },
        'resources-list'
      );
    });

  }

  onSearch(event: Event) {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }

  openArticle(slug: string) {
    const article = this.articles().find((item) => item.slug === slug);
    if (!article) return;
    this.router.navigate(['/p', this.articleService.getArticleUrlSlug(article)]);
  }

  getPremiumBadgeText(premiumFeature: string): string {
    const features: Record<string, string> = {
      'measurements': this.translate.instant('resources.premiumFeatures.measurements'),
      'diversificare': this.translate.instant('resources.premiumFeatures.diversificare'),
      'feeding': this.translate.instant('resources.premiumFeatures.feeding'),
      'teething': this.translate.instant('resources.premiumFeatures.teething'),
      'development': this.translate.instant('resources.premiumFeatures.development'),
      'treatments': this.translate.instant('resources.premiumFeatures.treatments')
    };
    return features[premiumFeature] || this.translate.instant('resources.premiumFeatures.default');
  }

}
