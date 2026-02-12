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
import { ARTICLE_11_DATA } from './article-11.data';
import { ARTICLE_12_DATA } from './article-12.data';
import { ARTICLE_13_DATA } from './article-13.data';
import { ARTICLE_14_DATA } from './article-14.data';
import { ARTICLE_15_DATA } from './article-15.data';
import { ARTICLE_16_DATA } from './article-16.data';
import { ARTICLE_17_DATA } from './article-17.data';
import { ARTICLE_18_DATA } from './article-18.data';
import { ARTICLE_19_DATA } from './article-19.data';
import { ARTICLE_20_DATA } from './article-20.data';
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
  ARTICLE_11_DATA,
  ARTICLE_12_DATA,
  ARTICLE_13_DATA,
  ARTICLE_14_DATA,
  ARTICLE_15_DATA,
  ARTICLE_16_DATA,
  ARTICLE_17_DATA,
  ARTICLE_18_DATA,
  ARTICLE_19_DATA,
  ARTICLE_20_DATA,
  ARTICLE_101_DATA,
];

export function getArticleById(id: number): Article | undefined {
  return ALL_ARTICLES.find(a => a.id === id);
}

export function getArticleBySlug(slug: string): Article | undefined {
  return ALL_ARTICLES.find(a => a.slug === slug);
}
