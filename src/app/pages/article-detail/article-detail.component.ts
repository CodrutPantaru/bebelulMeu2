import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  AfterViewInit,
  ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { ArticleService } from '../../services/article.service';
import { SeoService } from '../../services/seo.service';
import { AnalyticsService } from '../../services/analytics.service';
import { PlatformConfigService } from '../../services/platform-config.service';
import { Article, ContentBlock } from '../../models/article.model';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

interface TableOfContentsItem {
  id: string;
  title: string;
  level: number;
}

@Component({
  selector: 'app-article-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, Header, PageFooterComponent, TranslateModule],
  templateUrl: './article-detail.component.html',
  styleUrl: './article-detail.component.css',
})
export class ArticleDetailComponent implements OnInit, AfterViewInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private articleService = inject(ArticleService);
  private seo = inject(SeoService);
  private analytics = inject(AnalyticsService);
  private platformConfig = inject(PlatformConfigService);
  private elementRef = inject(ElementRef);
  private t = inject(TranslateService);
  private destroy$ = new Subject<void>();

  article = signal<Article | null>(null);
  relatedArticles = signal<Article[]>([]);
  tableOfContents = signal<TableOfContentsItem[]>([]);
  showTOC = signal(false);

  ngOnInit() {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const slug = params['slug'];
      const article = this.articleService.getArticleBySlug(slug);

      if (!article) {
        this.router.navigateByUrl('/resources/');
        return;
      }

      this.article.set(article);
      this.relatedArticles.set(this.articleService.getRelatedArticles(article.id));
      this.tableOfContents.set(this.extractTableOfContents(article.content));

      // Re-run scroll animations now that the DOM has the content blocks
      queueMicrotask(() => this.setupScrollAnimations());

      // SEO with article-specific meta tags
      this.seo.updateMetaTags({
        title: `${article.title} - Bebelul Meu`,
        description: article.answerSummary || article.excerpt,
        keywords: article.tags.join(', '),
        author: article.author,
        type: 'article',
        image: article.imageUrl,
        url: `https://bebelulmeu.ro/resources/${article.slug}/`,
      });

      // Add article-specific meta tags
      this.addArticleMetaTags(article);
      this.addArticleStructuredData(article);
    });
  }

  articleUrl(slug: string): string {
    return `/resources/${slug}/`;
  }

  navigateToFeature(feature: string) {
    const route = this.getFeatureRoute(feature);
    if (route) {
      this.router.navigate([route]);
    } else {
      this.navigateToUpgrade(feature);
    }
  }

  navigateToUpgrade(feature: string) {
    this.trackArticleCtaClick('feature_upgrade');
    this.router.navigate(['/upgrade'], {
      queryParams: { feature, source: 'article_feature' },
    });
  }

  getFeatureRoute(premiumFeature: string): string | null {
    const routes: Record<string, string> = {
      measurements: '/measurements',
      diversificare: '/diversificare',
      feeding: '/feeding',
      teething: '/teething',
      development: '/development',
      treatments: '/treatments',
    };
    return routes[premiumFeature] || null;
  }

  shareArticle() {
    const article = this.article();
    if (!article) return;

    this.analytics.trackEvent({
      category: 'Content',
      action: 'article_share_click',
      label: article.slug,
      metadata: this.articleAnalyticsMetadata(article),
    });

    const url = window.location.href;
    const title = article.title;
    const text = `${article.excerpt}\n\n📱 ${this.t.instant(
      'article.share.readOnApp'
    )} - ${this.t.instant('article.share.brandTagline')}`;
    const logoUrl = '/assets/icons/appIcon-192.png'; // Logo aplicației

    // Setează meta tags pentru share (Open Graph)
    this.seo.updateMetaTags({
      title: article.title,
      description: article.excerpt,
      image: logoUrl,
      url: url,
      type: 'article',
    });

    if (navigator.share) {
      navigator
        .share({
          title,
          text,
          url,
          // Nota: Imaginea se va lua automat din meta tags (og:image) de social media platforms
        })
        .catch(() => {
          this.shareViaClipboard(article);
        });
    } else {
      this.shareViaClipboard(article);
    }
  }

  private shareViaClipboard(article: Article) {
    const shareText = `📚 ${article.title}\n\n${article.excerpt}\n\n👉 ${this.t.instant(
      'article.share.readOnApp'
    )}:\n${window.location.href}`;

    navigator.clipboard
      .writeText(shareText)
      .then(() => {
        alert(
          `${this.t.instant('article.copiedToClipboard')}\n\n${this.t.instant('article.shareNote')}`
        );
      })
      .catch(() => {
        // Fallback - copy only URL
        navigator.clipboard.writeText(window.location.href).then(() => {
          alert(this.t.instant('article.linkCopied'));
        });
      });
  }

  getPremiumBadgeText(premiumFeature: string): string {
    const key = `article.badge.${premiumFeature}`;
    const translated = this.t.instant(key);
    if (translated && translated !== key) {
      return translated;
    }
    return this.t.instant('article.badge.default');
  }

  showTrialCta(): boolean {
    return this.platformConfig.hasUpgradeFeatures;
  }

  getArticleCtaQueryParams(article: Article): Record<string, string> {
    const params: Record<string, string> = {
      source: 'seo_article',
      from: `/resources/${article.slug}/`,
      trial: '1',
    };

    if (article.premiumFeature) {
      params['feature'] = article.premiumFeature;
    }

    return params;
  }

  trackArticleCtaClick(action: 'trial' | 'open_app' | 'feature_upgrade'): void {
    const article = this.article();
    if (!article) return;

    this.analytics.trackConversion(`article_${action}_click`, undefined, {
      ...this.articleAnalyticsMetadata(article),
      source: 'seo_article',
      path: window.location.pathname,
    });
  }

  trackRelatedArticleClick(related: Article): void {
    const article = this.article();

    this.analytics.trackEvent({
      category: 'Content',
      action: 'related_article_click',
      label: related.slug,
      metadata: {
        sourceArticleId: article?.id,
        sourceArticleSlug: article?.slug,
        targetArticleId: related.id,
        targetArticleSlug: related.slug,
        targetCategory: related.category,
      },
    });
  }

  applyInlineFormatting(text: string | undefined): string {
    if (!text) return '';

    let formatted = text;
    // Links [text](url)
    formatted = formatted.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank">$1</a>');
    // Bold **text** and __text__
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    formatted = formatted.replace(/__(.+?)__/g, '<strong>$1</strong>');
    // Italic *text* and _text_
    formatted = formatted.replace(/\*([^\*]+)\*/g, '<em>$1</em>');
    formatted = formatted.replace(/_([^_]+)_/g, '<em>$1</em>');
    // Code `text`
    formatted = formatted.replace(/`([^`]+)`/g, '<code>$1</code>');

    return formatted;
  }

  private extractTableOfContents(blocks: ContentBlock[]): TableOfContentsItem[] {
    const toc: TableOfContentsItem[] = [];

    blocks.forEach((block, index) => {
      // Only include h2 and h3 headings (2 levels)
      if (
        block.type === 'heading' &&
        block.level &&
        block.content &&
        (block.level === 2 || block.level === 3)
      ) {
        const id = `heading-${index}-${this.slugify(block.content)}`;
        toc.push({
          id,
          title: block.content,
          level: block.level,
        });
      }
    });

    return toc;
  }

  private slugify(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  scrollToHeading(id: string) {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      this.showTOC.set(false);
    }
  }

  getHeadingId(index: number, content: string | undefined): string {
    if (!content) return `heading-${index}`;
    return `heading-${index}-${this.slugify(content)}`;
  }

  ngAfterViewInit() {
    // Initial call (may be empty if content not yet loaded)
    this.setupScrollAnimations();
  }

  private setupScrollAnimations() {
    const host = this.elementRef?.nativeElement;
    if (!host) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-in');
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px',
      }
    );

    // Observe all content blocks (detach previous observers by re-instantiating)
    const blocks = host.querySelectorAll('.content-block');
    blocks.forEach((block: Element) => observer.observe(block));
  }

  /**
   * Add article-specific meta tags for better social media sharing
   */
  private addArticleMetaTags(article: Article): void {
    const metaService = this.elementRef.nativeElement.ownerDocument.head;

    // Remove existing article meta tags if any
    const existingTags = metaService.querySelectorAll('meta[property^="article:"]');
    existingTags.forEach((tag: Element) => tag.remove());

    // Create article-specific meta tags
    const metaTags = [
      { property: 'article:published_time', content: article.publishedDate },
      { property: 'article:author', content: article.author },
      { property: 'article:section', content: article.category },
    ];

    // Add article tags
    if (article.tags && article.tags.length > 0) {
      article.tags.forEach((tag) => {
        metaTags.push({
          property: 'article:tag',
          content: tag,
        });
      });
    }

    // Insert meta tags into document head
    metaTags.forEach((tagData) => {
      const meta = this.elementRef.nativeElement.ownerDocument.createElement('meta');
      meta.setAttribute('property', tagData.property);
      meta.setAttribute('content', tagData.content);
      metaService.appendChild(meta);
    });
  }

  private addArticleStructuredData(article: Article): void {
    const articleUrl = `https://bebelulmeu.ro/resources/${article.slug}/`;
    const imageUrl = article.imageUrl?.startsWith('http')
      ? article.imageUrl
      : `https://bebelulmeu.ro${
          article.imageUrl || '/assets/icons/pwaIcons/maskable_icon_x512.png'
        }`;

    this.seo.addStructuredData(
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: article.title,
        description: article.answerSummary || article.excerpt,
        author: {
          '@type': 'Person',
          name: article.author,
        },
        datePublished: article.publishedDate,
        dateModified: article.publishedDate,
        image: imageUrl,
        mainEntityOfPage: articleUrl,
        publisher: {
          '@type': 'Organization',
          name: 'Bebelul Meu',
          logo: {
            '@type': 'ImageObject',
            url: 'https://bebelulmeu.ro/assets/icons/pwaIcons/maskable_icon_x512.png',
          },
        },
      },
      'article-page'
    );

    this.seo.addStructuredData(
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Acasa',
            item: 'https://bebelulmeu.ro/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Resurse',
            item: 'https://bebelulmeu.ro/resources/',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: article.title,
            item: articleUrl,
          },
        ],
      },
      'article-breadcrumbs'
    );

    if (article.faq?.length) {
      this.seo.addStructuredData(
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: article.faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
        'article-faq'
      );
    }
  }

  private articleAnalyticsMetadata(article: Article): Record<string, string | number | undefined> {
    return {
      articleId: article.id,
      articleSlug: article.slug,
      category: article.category,
      premiumFeature: article.premiumFeature,
    };
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
