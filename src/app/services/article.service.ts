import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { Article, ArticleCategory } from '../models/article.model';

@Injectable({
  providedIn: 'root'
})
export class ArticleService {
  private articles = signal<Article[]>([]);
  private isLoaded = signal(false);
  private loadPromise: Promise<void>;
  private translate = inject(TranslateService);
  constructor(private readonly http: HttpClient){
    // Keep a promise reference so consumers can await data readiness
    this.loadPromise = this.loadArticles();
  }

  // Load all articles from JSON files
  private async loadArticles() {
    if (this.isLoaded()) return;

    try {
      const articles: Article[] = [];
      
      // Load articles 1-9 from individual JSON files
      for (let i = 1; i <= 10; i++) {
        try {
          const article = await firstValueFrom(
            this.http.get<Article>(`/assets/data/article-${i}.json`)
          );
          articles.push(article);
        } catch (error) {
          console.error(`Failed to load article-${i}.json:`, error);
        }
      }

      this.articles.set(articles);
      this.isLoaded.set(true);
    } catch (error) {
      console.error('Failed to load articles:', error);
    }
  }

  // Computed values
  allArticles = computed(() => this.articles());

  categories = computed(() => {
    const articles = this.articles();
    const categoryMap = new Map<string, { count: number; icon: string }>();

    articles.forEach(article => {
      const existing = categoryMap.get(article.category);
      if (existing) {
        existing.count++;
      } else {
        categoryMap.set(article.category, {
          count: 1,
          icon: this.getCategoryIcon(article.category)
        });
      }
    });

    return Array.from(categoryMap.entries()).map(([roName, data]) => {
      const keyMap: Record<string, string> = {
        'Sănătate & Dezvoltare': 'health',
        'Vaccin & Imunizare': 'vaccines',
        'Nutriție & Hrănire': 'nutrition',
        'Somn & Rutină': 'sleep',
        'Piele & Erupții': 'skin',
        'Digestie & Scaun': 'digestion',
      };
      const categoryKey = keyMap[roName] || 'health';
      return {
        id: this.slugify(roName),
        name: this.translate.instant(`articles.categories.${categoryKey}.name`),
        description: this.getCategoryDescription(roName),
        icon: data.icon,
        count: data.count
      };
    });
  });

  // Get article by slug (sync, assumes data already loaded)
  getArticleBySlug(slug: string): Article | undefined {
    const article = this.articles().find(a => a.slug === slug);
    if (article) {
      // Content is already in block format from JSON
      return article;
    }
    return undefined;
  }

  // Get article by slug, waiting for the initial load to finish
  async getArticleBySlugWhenReady(slug: string): Promise<Article | undefined> {
    await this.loadPromise;
    return this.getArticleBySlug(slug);
  }

  // Get articles by category
  getArticlesByCategory(categoryId: string): Article[] {
    const categoryName = this.categories().find(c => c.id === categoryId)?.name;
    if (!categoryName) return [];
    return this.articles().filter(a => a.category === categoryName);
  }

  // Get related articles
  getRelatedArticles(articleId: number): Article[] {
    const article = this.articles().find(a => a.id === articleId);
    if (!article?.relatedArticles) return [];
    return this.articles().filter(a => article.relatedArticles?.includes(a.id));
  }

  // Search articles
  searchArticles(query: string): Article[] {
    const q = this.normalizeForSearch(query);
    return this.articles().filter(a => {
      // Extract text content from blocks
      const contentText = this.normalizeForSearch(this.extractTextFromBlocks(a.content));
      const titleNorm = this.normalizeForSearch(a.title);
      const excerptNorm = this.normalizeForSearch(a.excerpt);
      
      return (
        titleNorm.includes(q) ||
        excerptNorm.includes(q) ||
        a.tags.some(t => this.normalizeForSearch(t).includes(q)) ||
        contentText.includes(q)
      );
    });
  }

  private normalizeForSearch(text: string): string {
    if (!text) return '';
    // Remove diacritics and convert to lowercase
    return text
      .toLowerCase()
      .normalize('NFD')  // Decompose characters with diacritics
      .replace(/[\u0300-\u036f]/g, '');  // Remove diacritical marks
  }

  private extractTextFromBlocks(blocks: any[]): string {
    if (!Array.isArray(blocks)) return '';
    
    return blocks.map(block => {
      switch (block.type) {
        case 'heading':
        case 'paragraph':
        case 'blockquote':
          return block.content || '';
        case 'list':
          return (block.items || []).join(' ');
        case 'table':
          if (block.table) {
            const headerText = (block.table.headers || []).join(' ');
            const rowText = (block.table.rows || []).map((r: string[]) => r.join(' ')).join(' ');
            return headerText + ' ' + rowText;
          }
          return '';
        default:
          return '';
      }
    }).join(' ');
  }

  private slugify(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  private getCategoryIcon(category: string): string {
    const categoryMap: Record<string, string> = {
      'Sănătate & Dezvoltare': '🏥',
      'Vaccin & Imunizare': '💉',
      'Nutriție & Hrănire': '🍼',
      'Somn & Rutină': '😴',
      'Piele & Erupții': '🔴',
      'Digestie & Scaun': '💩',
    };
    return categoryMap[category] || '📄';
  }

  private getCategoryDescription(category: string): string {
    const keyMap: Record<string, string> = {
      'Sănătate & Dezvoltare': 'health',
      'Vaccin & Imunizare': 'vaccines',
      'Nutriție & Hrănire': 'nutrition',
      'Somn & Rutină': 'sleep',
      'Piele & Erupții': 'skin',
      'Digestie & Scaun': 'digestion',
    };
    const categoryKey = keyMap[category] || 'health';
    return this.translate.instant(`articles.categories.${categoryKey}.description`);
  }
}
