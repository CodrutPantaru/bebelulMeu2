import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:bebelul_meu_mobile/features/resources/data/article_repository.dart';
import 'package:bebelul_meu_mobile/features/resources/domain/models/article.dart';
import 'package:bebelul_meu_mobile/features/resources/presentation/article_detail_page.dart';
import 'package:flutter/material.dart';

class ResourcesPage extends StatefulWidget {
  const ResourcesPage({super.key});

  @override
  State<ResourcesPage> createState() => _ResourcesPageState();
}

class _ResourcesPageState extends State<ResourcesPage> {
  late final Future<List<Article>> _articlesFuture;
  String _query = '';
  String? _topicSlug;

  @override
  void initState() {
    super.initState();
    _articlesFuture = ArticleRepository().loadArticles();
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return FeaturePageScaffold(
      title: 'Resurse',
      subtitle: 'Biblioteca de articole si ghiduri din aplicatia Angular.',
      contentPadding: const EdgeInsets.fromLTRB(20, 18, 20, 36),
      maxWidth: 760,
      child: FutureBuilder<List<Article>>(
        future: _articlesFuture,
        builder: (context, snapshot) {
          if (snapshot.hasError) {
            return _ResourceError(message: snapshot.error.toString());
          }

          if (!snapshot.hasData) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(32),
                child: CircularProgressIndicator(color: palette.primary),
              ),
            );
          }

          final allArticles = snapshot.data!;
          final filtered = _filterArticles(allArticles);
          final activeTopic = _topicBySlug(_topicSlug);

          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _SearchBox(
                query: _query,
                onChanged: (value) => setState(() => _query = value),
              ),
              const SizedBox(height: 16),
              _TopicStrip(
                activeSlug: _topicSlug,
                topics: resourceTopics,
                onSelected: (slug) {
                  setState(() => _topicSlug = _topicSlug == slug ? null : slug);
                },
              ),
              const SizedBox(height: 18),
              _ResourceHero(
                count: filtered.length,
                total: allArticles.length,
                topic: activeTopic,
              ),
              const SizedBox(height: 18),
              if (filtered.isEmpty)
                const _EmptyArticles()
              else
                for (final article in filtered.take(80)) ...[
                  _ArticleCard(
                    article: article,
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => ArticleDetailPage(
                          article: article,
                          related: _relatedArticles(allArticles, article),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
            ],
          );
        },
      ),
    );
  }

  List<Article> _filterArticles(List<Article> articles) {
    final q = _normalize(_query);
    final topic = _topicBySlug(_topicSlug);

    return articles.where((article) {
      final searchable = _normalize([
        article.title,
        article.excerpt,
        article.category,
        article.tags.join(' '),
        article.content.map((block) => block.content ?? '').join(' '),
      ].join(' '));
      final matchesQuery = q.isEmpty || searchable.contains(q);
      final matchesTopic = topic == null ||
          topic.keywords
              .any((keyword) => searchable.contains(_normalize(keyword)));
      return matchesQuery && matchesTopic;
    }).toList(growable: false);
  }

  ResourceTopic? _topicBySlug(String? slug) {
    if (slug == null) {
      return null;
    }
    for (final topic in resourceTopics) {
      if (topic.slug == slug) {
        return topic;
      }
    }
    return null;
  }

  List<Article> _relatedArticles(List<Article> articles, Article article) {
    if (article.relatedArticles.isEmpty) {
      return articles
          .where((item) =>
              item.category == article.category && item.id != article.id)
          .take(3)
          .toList(growable: false);
    }

    return articles
        .where((item) => article.relatedArticles.contains(item.id))
        .take(3)
        .toList(growable: false);
  }

  String _normalize(String value) {
    return value
        .toLowerCase()
        .replaceAll(RegExp(r'[ăâ]'), 'a')
        .replaceAll('î', 'i')
        .replaceAll('ș', 's')
        .replaceAll('ţ', 't')
        .replaceAll('ț', 't');
  }
}

class _SearchBox extends StatelessWidget {
  const _SearchBox({
    required this.query,
    required this.onChanged,
  });

  final String query;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return TextField(
      onChanged: onChanged,
      decoration: InputDecoration(
        hintText: 'Cauta febra, somn, diversificare...',
        prefixIcon: Icon(Icons.search_rounded, color: palette.primary),
        filled: true,
        fillColor: palette.surface,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(22),
          borderSide: BorderSide(color: palette.surfaceBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(22),
          borderSide: BorderSide(color: palette.surfaceBorder),
        ),
      ),
    );
  }
}

class _TopicStrip extends StatelessWidget {
  const _TopicStrip({
    required this.activeSlug,
    required this.topics,
    required this.onSelected,
  });

  final String? activeSlug;
  final List<ResourceTopic> topics;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          for (final topic in topics) ...[
            ChoiceChip(
              label: Text(topic.title),
              selected: activeSlug == topic.slug,
              onSelected: (_) => onSelected(topic.slug),
              selectedColor: palette.primarySoft,
              labelStyle: TextStyle(
                fontWeight: FontWeight.w800,
                color: activeSlug == topic.slug
                    ? palette.primary
                    : palette.textSecondary,
              ),
            ),
            const SizedBox(width: 8),
          ],
        ],
      ),
    );
  }
}

class _ResourceHero extends StatelessWidget {
  const _ResourceHero({
    required this.count,
    required this.total,
    this.topic,
  });

  final int count;
  final int total;
  final ResourceTopic? topic;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(26),
        gradient: LinearGradient(colors: palette.resourcesGradient),
        border: Border.all(color: palette.resourcesBorder),
      ),
      child: Row(
        children: [
          Container(
            width: 54,
            height: 54,
            decoration: BoxDecoration(
              color: palette.surface.withValues(alpha: 0.7),
              borderRadius: BorderRadius.circular(18),
            ),
            child: Icon(Icons.menu_book_rounded, color: palette.primary),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  topic?.title ?? '$total articole disponibile',
                  style: TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  topic?.description ?? '$count rezultate in filtrul curent',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: palette.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ArticleCard extends StatelessWidget {
  const _ArticleCard({
    required this.article,
    required this.onTap,
  });

  final Article article;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(24),
        child: Ink(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: palette.surface,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: palette.surfaceBorder),
            boxShadow: [
              BoxShadow(
                color: palette.surfaceShadow.withValues(alpha: 0.45),
                blurRadius: 14,
                offset: const Offset(0, 7),
              ),
            ],
          ),
          child: Row(
            children: [
              Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  color: palette.primarySoft,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Icon(Icons.article_outlined, color: palette.primary),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      article.category,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w900,
                        color: palette.primary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      article.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      article.excerpt,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Icon(Icons.chevron_right_rounded, color: palette.textSecondary),
            ],
          ),
        ),
      ),
    );
  }
}

class _EmptyArticles extends StatelessWidget {
  const _EmptyArticles();

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Text(
        'Nu am gasit articole pentru filtrul curent.',
        textAlign: TextAlign.center,
        style: TextStyle(
          color: palette.textSecondary,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

class _ResourceError extends StatelessWidget {
  const _ResourceError({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: palette.dangerSoft,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: palette.danger),
      ),
      child: Text(
        'Nu am putut incarca articolele: $message',
        style: TextStyle(
          color: palette.danger,
          fontWeight: FontWeight.w800,
        ),
      ),
    );
  }
}
