import { Component, inject, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ArticleService } from '../../services/article.service';
import { SeoService } from '../../services/seo.service';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';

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
  private route = inject(ActivatedRoute);
  private seo = inject(SeoService);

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
      title: 'Resurse & Articole - Bebelul Meu',
      description: 'Ghiduri complete pentru părinți: vaccinări, diversificare, somn, dezvoltare bebeluș. Articole scrise de medici pediatri și specialiști în nutriție.',
      keywords: 'articole bebeluș, ghid părinți, vaccinări copii, diversificare, somn bebeluș, dezvoltare copil, hrănire bebeluș, măsurători copii',
      author: 'Echipa Bebelul Meu',
      type: 'website'
    });

    // Restore selected category from query params
    this.route.queryParams.subscribe(params => {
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
      'measurements': 'Măsurători Pro',
      'diversificare': 'Diversificare Pro',
      'feeding': 'Hrănire Pro',
      'teething': 'Dințișori Pro',
      'development': 'Dezvoltare Pro',
      'treatments': 'Tratamente Pro'
    };
    return features[premiumFeature] || 'Pro Feature';
  }
}
