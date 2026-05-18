import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Header } from '../../components/header/header';
import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { Article } from '../../models/article.model';
import { ArticleService } from '../../services/article.service';
import { SeoService } from '../../services/seo.service';
import { ResourceTopic } from '../../data/resource-topics.data';

@Component({
  selector: 'app-resource-topic',
  standalone: true,
  imports: [CommonModule, RouterModule, Header, PageFooterComponent],
  templateUrl: './resource-topic.component.html',
  styleUrl: './resource-topic.component.css',
})
export class ResourceTopicComponent {
  private route = inject(ActivatedRoute);
  private articleService = inject(ArticleService);
  private seo = inject(SeoService);

  topic = signal<ResourceTopic | null>(null);
  articles = signal<Article[]>([]);

  constructor() {
    this.route.params.subscribe((params) => {
      const topic = this.articleService.getTopicBySlug(params['topic']);
      const articles = topic ? this.articleService.getArticlesForTopic(topic.slug) : [];

      this.topic.set(topic || null);
      this.articles.set(articles);

      if (!topic) {
        return;
      }

      const url = `/resources/topic/${topic.slug}/`;
      this.seo.updateMetaTags({
        title: `${topic.title} - Bebelul Meu`,
        description: topic.description,
        keywords: topic.focusTerms.join(', '),
        type: 'website',
        url,
      });

      this.seo.addStructuredData(
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: topic.title,
          url: `https://bebelulmeu.ro${url}`,
          description: topic.description,
        },
        'resource-topic'
      );

      this.seo.addStructuredData(
        {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          itemListElement: articles.slice(0, 20).map((article, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: `https://bebelulmeu.ro/resources/${article.slug}/`,
            name: article.title,
          })),
        },
        'resource-topic-list'
      );
    });
  }

  articleUrl(slug: string): string {
    return `/resources/${slug}/`;
  }
}
