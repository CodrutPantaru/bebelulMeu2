// Content block types
export interface ContentBlock {
  type: 'heading' | 'paragraph' | 'list' | 'table' | 'blockquote' | 'divider';
  content?: string; // For heading, paragraph, blockquote
  level?: number; // For heading (1-4)
  items?: string[]; // For list items
  ordered?: boolean; // For list (ul vs ol)
  table?: {
    headers: string[];
    rows: string[][];
  }; // For table
}

export interface ArticleReference {
  label: string;
  url: string;
  publisher?: string;
}

export interface ArticleFaqItem {
  question: string;
  answer: string;
}

export interface ArticleReviewInfo {
  lastReviewed: string;
  reviewedBy: string;
  methodology?: string;
}

export interface Article {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: ContentBlock[]; // Changed from string to ContentBlock array
  category: string;
  readTime: string;
  publishedDate: string;
  author: string;
  imageUrl?: string;
  tags: string[];
  premiumFeature?: string; // Legătura cu funcțiile Pro (measurements, feeding, etc.)
  relatedArticles?: number[]; // IDs of related articles
  answerSummary?: string;
  faq?: ArticleFaqItem[];
  references?: ArticleReference[];
  review?: ArticleReviewInfo;
}

export interface ArticleCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  count: number;
}
