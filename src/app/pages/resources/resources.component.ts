import { Component, OnDestroy, inject, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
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
export class ResourcesComponent implements OnDestroy {
  articleService = inject(ArticleService); // Made public for template access
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private seo = inject(SeoService);
  private translate = inject(TranslateService);
  private destroy$ = new Subject<void>();

  searchQuery = signal('');
  selectedCategory = signal<string | null>(null);

  articles = computed(() => {
    const query = this.searchQuery();
    const category = this.selectedCategory();

    let filtered = this.articleService.allArticles();

    if (query) {
      filtered = this.articleService.searchArticles(query);
    }

    if (category) {
      filtered = filtered.filter(a => a.category === category);
    }

    return filtered;
  });

  categories = this.articleService.categories;

  constructor() {
    this.seo.updateMetaTags({
      title: this.translate.instant('resources.seo.title'),
      description: this.translate.instant('resources.seo.description'),
      keywords: this.translate.instant('resources.seo.keywords'),
      author: this.translate.instant('resources.seo.author'),
      type: 'website'
    });

    // Restore selected category from query params
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const category = params['category'] || null;
      this.selectedCategory.set(category);
    });
  }

  onSearch(event: Event) {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }

  selectCategory(categoryName: string | null) {
    this.selectedCategory.set(categoryName);
  }

  getCategoryClass(categoryName: string | null): string {
    return this.selectedCategory() === categoryName 
      ? 'bg-indigo-600 text-white' 
      : 'bg-white text-slate-700 hover:bg-slate-50';
  }

  openArticle(slug: string) {
    const queryParams = this.selectedCategory() ? { category: this.selectedCategory() } : {};
    this.router.navigate(['/resources', slug], { queryParams });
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

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
