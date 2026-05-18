import { Injectable, signal, computed, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import {
  Article,
  ArticleCategory,
  ArticleFaqItem,
  ArticleReference,
  ArticleReviewInfo,
  ContentBlock,
} from '../models/article.model';
import { ALL_ARTICLES } from '../data/articles';
import { RESOURCE_TOPICS, ResourceTopic } from '../data/resource-topics.data';
import { BrandTextService } from './brand-text.service';

@Injectable({
  providedIn: 'root',
})
export class ArticleService {
  private brandText = inject(BrandTextService);
  private translate = inject(TranslateService);
  private articles = signal<Article[]>(
    ALL_ARTICLES.map((article) => this.enrichArticle(this.brandText.transform(article)))
  );

  allArticles = computed(() => this.articles());

  topicHubs = computed(() =>
    RESOURCE_TOPICS.map((topic) => ({
      ...topic,
      count: this.getArticlesForTopic(topic.slug).length,
    }))
  );

  categories = computed(() => {
    const categoryMap = new Map<string, ArticleCategory>();

    this.articles().forEach((article) => {
      const categoryKey = this.getCategoryKey(article.category);
      const existing = categoryMap.get(categoryKey);

      if (existing) {
        existing.count += 1;
        return;
      }

      categoryMap.set(categoryKey, this.buildCategory(categoryKey));
    });

    return Array.from(categoryMap.values()).sort((left, right) => right.count - left.count);
  });

  getArticleBySlug(slug: string): Article | undefined {
    return this.articles().find((article) => article.slug === slug);
  }

  getArticlesByCategory(categoryId: string): Article[] {
    return this.articles().filter(
      (article) => this.getCategoryKey(article.category) === categoryId
    );
  }

  getTopicBySlug(slug: string): ResourceTopic | undefined {
    return RESOURCE_TOPICS.find((topic) => topic.slug === slug);
  }

  getArticlesForTopic(topicSlug: string): Article[] {
    const topic = this.getTopicBySlug(topicSlug);
    if (!topic) return [];

    return this.articles()
      .filter((article) => this.matchesTopic(article, topic))
      .sort((left, right) => right.id - left.id);
  }

  getRelatedArticles(articleId: number): Article[] {
    const article = this.articles().find((item) => item.id === articleId);
    if (!article?.relatedArticles) return [];
    return this.articles().filter((item) => article.relatedArticles?.includes(item.id));
  }

  searchArticles(query: string): Article[] {
    const q = this.normalizeForSearch(query);

    return this.articles().filter((article) => {
      const contentText = this.normalizeForSearch(this.extractTextFromBlocks(article.content));
      const titleNorm = this.normalizeForSearch(article.title);
      const excerptNorm = this.normalizeForSearch(article.excerpt);

      return (
        titleNorm.includes(q) ||
        excerptNorm.includes(q) ||
        article.tags.some((tag) => this.normalizeForSearch(tag).includes(q)) ||
        contentText.includes(q)
      );
    });
  }

  private normalizeForSearch(text: string): string {
    if (!text) return '';

    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  private matchesTopic(article: Article, topic: ResourceTopic): boolean {
    const searchableFields =
      topic.matchScope === 'metadata'
        ? [article.title, article.excerpt, article.category, article.tags.join(' ')]
        : [
            article.title,
            article.excerpt,
            article.category,
            article.tags.join(' '),
            this.extractTextFromBlocks(article.content),
          ];

    const haystack = this.normalizeForSearch(searchableFields.join(' '));

    return topic.keywords.some((keyword) => haystack.includes(this.normalizeForSearch(keyword)));
  }

  private enrichArticle(article: Article): Article {
    const review = article.review || this.buildReviewInfo(article);
    const answerSummary = article.answerSummary || article.excerpt;
    const faq = article.faq?.length ? article.faq : this.buildDerivedFaq(article);
    const references = article.references?.length
      ? article.references
      : this.buildDefaultReferences(article);

    return {
      ...article,
      answerSummary,
      faq,
      references,
      review,
    };
  }

  private buildReviewInfo(article: Article): ArticleReviewInfo {
    return {
      lastReviewed: article.publishedDate,
      reviewedBy: 'Echipa editoriala Bebelul Meu',
      methodology:
        'Sinteza educationala bazata pe surse institutionale pediatrice si de sanatate publica',
    };
  }

  private buildDerivedFaq(article: Article): ArticleFaqItem[] {
    const faq: ArticleFaqItem[] = [];
    const sectionMap = [
      { heading: 'ce monitorizezi acasa', question: 'Ce urmaresti acasa?' },
      {
        heading: 'ce poti face pana vorbesti cu medicul',
        question: 'Ce poti face pana vorbesti cu medicul?',
      },
      {
        heading: 'cand suni pediatrul in aceeasi zi',
        question: 'Cand suni pediatrul in aceeasi zi?',
      },
      { heading: 'cand mergi la urgenta', question: 'Cand mergi la urgenta?' },
    ];

    for (const section of sectionMap) {
      const answer = this.extractAnswerForHeading(article.content, section.heading);
      if (answer) {
        faq.push({
          question: section.question,
          answer,
        });
      }
    }

    if (!faq.length) {
      faq.push({
        question: `Ce este important de retinut despre ${article.title.toLowerCase()}?`,
        answer: article.excerpt,
      });
    }

    return faq.slice(0, 4);
  }

  private extractAnswerForHeading(blocks: ContentBlock[], headingNeedle: string): string | null {
    for (let index = 0; index < blocks.length; index += 1) {
      const block = blocks[index];
      if (block.type !== 'heading' || !block.content) continue;
      if (!this.normalizeForSearch(block.content).includes(headingNeedle)) continue;

      const next = blocks[index + 1];
      if (!next) return null;

      if (next.type === 'list' && next.items?.length) return next.items.join(' ');
      if (next.type === 'paragraph' && next.content) return next.content;
      if (next.type === 'table' && next.table?.rows?.length) {
        return next.table.rows.map((row) => row.join(' - ')).join(' ');
      }
    }

    return null;
  }

  private buildDefaultReferences(article: Article): ArticleReference[] {
    const haystack = this.normalizeForSearch(
      [article.title, article.excerpt, article.tags.join(' ')].join(' ')
    );

    const references: ArticleReference[] = [
      {
        label: 'HealthyChildren.org - American Academy of Pediatrics',
        url: 'https://www.healthychildren.org/English/ages-stages/baby/Pages/default.aspx',
        publisher: 'American Academy of Pediatrics',
      },
      {
        label: "MedlinePlus - Children's Health",
        url: 'https://medlineplus.gov/childrenshealth.html',
        publisher: 'U.S. National Library of Medicine',
      },
    ];

    if (
      haystack.includes('diversific') ||
      haystack.includes('formula') ||
      haystack.includes('lapte') ||
      haystack.includes('manc')
    ) {
      references.push(
        {
          label: 'CDC - Infant and Toddler Nutrition',
          url: 'https://www.cdc.gov/infant-toddler-nutrition/index.html',
          publisher: 'CDC',
        },
        {
          label: 'WHO - Infant and young child feeding',
          url: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
          publisher: 'WHO',
        }
      );
    }

    if (
      haystack.includes('somn') ||
      haystack.includes('respirat') ||
      haystack.includes('febra') ||
      haystack.includes('tuse')
    ) {
      references.push({
        label: 'NHS - Baby health',
        url: 'https://www.nhs.uk/baby/',
        publisher: 'NHS',
      });
    }

    if (
      haystack.includes('crest') ||
      haystack.includes('greutate') ||
      haystack.includes('inaltime') ||
      haystack.includes('lungime')
    ) {
      references.push({
        label: 'WHO - Child growth standards',
        url: 'https://www.who.int/health-topics/child-growth',
        publisher: 'WHO',
      });
    }

    return references.slice(0, 4);
  }

  private extractTextFromBlocks(blocks: ContentBlock[]): string {
    if (!Array.isArray(blocks)) return '';

    return blocks
      .map((block) => {
        switch (block.type) {
          case 'heading':
          case 'paragraph':
          case 'blockquote':
            return block.content || '';
          case 'list':
            return (block.items || []).join(' ');
          case 'table':
            if (!block.table) return '';
            return `${(block.table.headers || []).join(' ')} ${(block.table.rows || [])
              .map((row: string[]) => row.join(' '))
              .join(' ')}`.trim();
          default:
            return '';
        }
      })
      .join(' ');
  }

  private getCategoryKey(category: string): string {
    const normalized = this.normalizeForSearch(category);

    if (normalized.includes('vaccin') || normalized.includes('imuniz')) return 'vaccines';
    if (
      normalized.includes('somn') ||
      normalized.includes('rutina') ||
      normalized.includes('rutine')
    )
      return 'sleep';
    if (normalized.includes('piele') || normalized.includes('erupt')) return 'skin';
    if (normalized.includes('digest') || normalized.includes('scaun')) return 'digestion';
    if (
      normalized.includes('nutrit') ||
      normalized.includes('aliment') ||
      normalized.includes('hran')
    )
      return 'nutrition';
    if (
      normalized.includes('siguranta') ||
      normalized.includes('ingrijire') ||
      normalized.includes('practic') ||
      normalized.includes('finante')
    )
      return 'practical';
    return 'health';
  }

  private buildCategory(categoryKey: string): ArticleCategory {
    const translatedName = this.translate.instant(`articles.categories.${categoryKey}.name`);
    const translatedDescription = this.translate.instant(
      `articles.categories.${categoryKey}.description`
    );

    const fallbackMap: Record<string, { name: string; description: string; icon: string }> = {
      health: {
        name: 'Sanatate si dezvoltare',
        description: 'Articole despre simptome frecvente, dezvoltare si semne care cer evaluare.',
        icon: '🏥',
      },
      vaccines: {
        name: 'Vaccin si imunizare',
        description: 'Informatii utile despre imunizare si intrebari frecvente ale parintilor.',
        icon: '💉',
      },
      nutrition: {
        name: 'Nutritie si hranire',
        description: 'Alaptare, formula, diversificare si mesele bebelusului.',
        icon: '🍼',
      },
      sleep: {
        name: 'Somn si rutina',
        description: 'Somn, treziri dese, program si rutina zilnica.',
        icon: '😴',
      },
      skin: {
        name: 'Piele si eruptii',
        description: 'Iritatii, eruptii si ingrijirea pielii sensibile.',
        icon: '🔴',
      },
      digestion: {
        name: 'Digestie si scaun',
        description: 'Reflux, varsaturi, constipatie, diaree si scaun.',
        icon: '💩',
      },
      practical: {
        name: 'Practic pentru parinti',
        description: 'Siguranta, organizare si ghiduri utile pentru familie.',
        icon: '🧰',
      },
    };

    const fallback = fallbackMap[categoryKey] || fallbackMap['health'];

    return {
      id: categoryKey,
      name:
        translatedName !== `articles.categories.${categoryKey}.name`
          ? translatedName
          : fallback.name,
      description:
        translatedDescription !== `articles.categories.${categoryKey}.description`
          ? translatedDescription
          : fallback.description,
      icon: fallback.icon,
      count: 1,
    };
  }
}
