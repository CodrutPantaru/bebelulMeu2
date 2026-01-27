// Auto-generated file - do not edit manually
import { Article } from '../../models/article.model';

import { ARTICLE_1_DATA } from './article-1.data';
import { ARTICLE_2_DATA } from './article-2.data';
import { ARTICLE_3_DATA } from './article-3.data';
import { ARTICLE_4_DATA } from './article-4.data';
import { ARTICLE_5_DATA } from './article-5.data';
import { ARTICLE_6_DATA } from './article-6.data';
import { ARTICLE_7_DATA } from './article-7.data';
import { ARTICLE_8_DATA } from './article-8.data';
import { ARTICLE_9_DATA } from './article-9.data';
import { ARTICLE_101_DATA } from './article-101.data';

export const ALL_ARTICLES: Article[] = [
  ARTICLE_1_DATA,
  ARTICLE_2_DATA,
  ARTICLE_3_DATA,
  ARTICLE_4_DATA,
  ARTICLE_5_DATA,
  ARTICLE_6_DATA,
  ARTICLE_7_DATA,
  ARTICLE_8_DATA,
  ARTICLE_9_DATA,
  ARTICLE_101_DATA,
];

export function getArticleById(id: number): Article | undefined {
  return ALL_ARTICLES.find(a => a.id === id);
}

export function getArticleBySlug(slug: string): Article | undefined {
  return ALL_ARTICLES.find(a => a.slug === slug);
}
