class Article {
  const Article({
    required this.id,
    required this.title,
    required this.slug,
    required this.excerpt,
    required this.content,
    required this.category,
    required this.readTime,
    required this.publishedDate,
    required this.author,
    required this.tags,
    this.premiumFeature,
    this.relatedArticles = const [],
  });

  final int id;
  final String title;
  final String slug;
  final String excerpt;
  final List<ContentBlock> content;
  final String category;
  final String readTime;
  final String publishedDate;
  final String author;
  final List<String> tags;
  final String? premiumFeature;
  final List<int> relatedArticles;

  factory Article.fromMap(Map<String, dynamic> map) {
    return Article(
      id: map['id'] as int? ?? 0,
      title: cleanArticleText(map['title'] as String? ?? ''),
      slug: map['slug'] as String? ?? '',
      excerpt: cleanArticleText(map['excerpt'] as String? ?? ''),
      content: (map['content'] as List<dynamic>? ?? const [])
          .cast<Map<String, dynamic>>()
          .map(ContentBlock.fromMap)
          .toList(growable: false),
      category: cleanArticleText(map['category'] as String? ?? ''),
      readTime: cleanArticleText(map['readTime'] as String? ?? ''),
      publishedDate: map['publishedDate'] as String? ?? '',
      author: cleanArticleText(map['author'] as String? ?? ''),
      tags: (map['tags'] as List<dynamic>? ?? const [])
          .map((item) => cleanArticleText(item.toString()))
          .toList(growable: false),
      premiumFeature: map['premiumFeature'] as String?,
      relatedArticles: (map['relatedArticles'] as List<dynamic>? ?? const [])
          .whereType<int>()
          .toList(growable: false),
    );
  }
}

class ContentBlock {
  const ContentBlock({
    required this.type,
    this.content,
    this.level,
    this.items = const [],
    this.ordered = false,
    this.table,
  });

  final String type;
  final String? content;
  final int? level;
  final List<String> items;
  final bool ordered;
  final ArticleTable? table;

  factory ContentBlock.fromMap(Map<String, dynamic> map) {
    return ContentBlock(
      type: map['type'] as String? ?? 'paragraph',
      content: cleanArticleText(map['content'] as String? ?? ''),
      level: map['level'] as int?,
      items: (map['items'] as List<dynamic>? ?? const [])
          .map((item) => cleanArticleText(item.toString()))
          .toList(growable: false),
      ordered: map['ordered'] as bool? ?? false,
      table: map['table'] is Map<String, dynamic>
          ? ArticleTable.fromMap(map['table'] as Map<String, dynamic>)
          : null,
    );
  }
}

class ArticleTable {
  const ArticleTable({
    required this.headers,
    required this.rows,
  });

  final List<String> headers;
  final List<List<String>> rows;

  factory ArticleTable.fromMap(Map<String, dynamic> map) {
    return ArticleTable(
      headers: (map['headers'] as List<dynamic>? ?? const [])
          .map((item) => cleanArticleText(item.toString()))
          .toList(growable: false),
      rows: (map['rows'] as List<dynamic>? ?? const [])
          .map(
            (row) => (row as List<dynamic>)
                .map((item) => cleanArticleText(item.toString()))
                .toList(growable: false),
          )
          .toList(growable: false),
    );
  }
}

class ResourceTopic {
  const ResourceTopic({
    required this.slug,
    required this.title,
    required this.description,
    required this.keywords,
  });

  final String slug;
  final String title;
  final String description;
  final List<String> keywords;
}

String cleanArticleText(String value) {
  if (value.isEmpty) {
    return value;
  }

  final replacements = <String, String>{
    'È™': 's',
    'È›': 't',
    'Èš': 'T',
    'È˜': 'S',
    'Äƒ': 'a',
    'Ä‚': 'A',
    'Ã¢': 'a',
    'Ã‚': 'A',
    'Ã®': 'i',
    'ÃŽ': 'I',
    'È': 's',
    'È': 't',
    'Ã©': 'e',
    'â€¢': '-',
    'â€”': '-',
    'â€“': '-',
    'âœ…': '',
    'âŒ': '',
    'ðŸ‘¶': '',
    'ðŸ’‰': '',
    'ðŸš€': '',
  };

  var next = value.replaceAll(RegExp(r'\*\*'), '');
  for (final entry in replacements.entries) {
    next = next.replaceAll(entry.key, entry.value);
  }
  return next.replaceAll(RegExp(r'\s+'), ' ').trim();
}
