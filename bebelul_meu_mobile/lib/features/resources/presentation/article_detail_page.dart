import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:bebelul_meu_mobile/features/resources/domain/models/article.dart';
import 'package:flutter/material.dart';

class ArticleDetailPage extends StatelessWidget {
  const ArticleDetailPage({
    super.key,
    required this.article,
    this.related = const [],
  });

  final Article article;
  final List<Article> related;

  @override
  Widget build(BuildContext context) {
    return FeaturePageScaffold(
      title: 'Articol',
      subtitle: article.category,
      maxWidth: 760,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _ArticleHeader(article: article),
          const SizedBox(height: 18),
          _ArticleBody(blocks: article.content),
          if (related.isNotEmpty) ...[
            const SizedBox(height: 22),
            _RelatedArticles(articles: related),
          ],
        ],
      ),
    );
  }
}

class _ArticleHeader extends StatelessWidget {
  const _ArticleHeader({required this.article});

  final Article article;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: palette.surfaceBorder),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.5),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            article.title,
            style: TextStyle(
              fontSize: 25,
              height: 1.04,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          const SizedBox(height: 12),
          Text(
            article.excerpt,
            style: TextStyle(
              fontSize: 14,
              height: 1.35,
              fontWeight: FontWeight.w700,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              _MetaPill(text: article.readTime, icon: Icons.schedule_rounded),
              _MetaPill(text: article.author, icon: Icons.verified_rounded),
              _MetaPill(text: article.publishedDate, icon: Icons.event_rounded),
            ],
          ),
        ],
      ),
    );
  }
}

class _ArticleBody extends StatelessWidget {
  const _ArticleBody({required this.blocks});

  final List<ContentBlock> blocks;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: palette.surface.withValues(alpha: 0.92),
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (final block in blocks) _BlockRenderer(block: block),
        ],
      ),
    );
  }
}

class _BlockRenderer extends StatelessWidget {
  const _BlockRenderer({required this.block});

  final ContentBlock block;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final content = block.content ?? '';

    return switch (block.type) {
      'heading' => Padding(
          padding: EdgeInsets.only(
            top: (block.level ?? 2) <= 2 ? 18 : 12,
            bottom: 8,
          ),
          child: Text(
            content,
            style: TextStyle(
              fontSize: (block.level ?? 2) <= 2 ? 20 : 16,
              height: 1.12,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
        ),
      'list' => Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (var index = 0; index < block.items.length; index++)
                Padding(
                  padding: const EdgeInsets.only(bottom: 7),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        block.ordered ? '${index + 1}. ' : '- ',
                        style: TextStyle(
                          color: palette.primary,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      Expanded(
                        child: Text(
                          block.items[index],
                          style: TextStyle(
                            fontSize: 14,
                            height: 1.35,
                            fontWeight: FontWeight.w600,
                            color: palette.textSecondary,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
      'table' => _TableBlock(table: block.table),
      'blockquote' => Container(
          width: double.infinity,
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: palette.primarySoft,
            borderRadius: BorderRadius.circular(18),
          ),
          child: Text(
            content,
            style: TextStyle(
              fontWeight: FontWeight.w800,
              color: palette.primary,
            ),
          ),
        ),
      'divider' => Padding(
          padding: const EdgeInsets.symmetric(vertical: 12),
          child: Divider(color: palette.surfaceBorder),
        ),
      _ => Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: Text(
            content,
            style: TextStyle(
              fontSize: 14,
              height: 1.45,
              fontWeight: FontWeight.w600,
              color: palette.textSecondary,
            ),
          ),
        ),
    };
  }
}

class _TableBlock extends StatelessWidget {
  const _TableBlock({required this.table});

  final ArticleTable? table;

  @override
  Widget build(BuildContext context) {
    if (table == null) {
      return const SizedBox.shrink();
    }

    final palette = context.dashboardPalette;
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: DataTable(
          headingRowColor: WidgetStatePropertyAll(palette.primarySoft),
          border: TableBorder.all(color: palette.surfaceBorder),
          columns: [
            for (final header in table!.headers)
              DataColumn(
                label: Text(
                  header,
                  style: TextStyle(
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
              ),
          ],
          rows: [
            for (final row in table!.rows)
              DataRow(
                cells: [
                  for (var index = 0; index < table!.headers.length; index++)
                    DataCell(
                      Text(
                        index < row.length ? row[index] : '',
                        style: TextStyle(color: palette.textSecondary),
                      ),
                    ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}

class _MetaPill extends StatelessWidget {
  const _MetaPill({
    required this.text,
    required this.icon,
  });

  final String text;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      decoration: BoxDecoration(
        color: palette.primarySoft,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: palette.primary),
          const SizedBox(width: 5),
          ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 210),
            child: Text(
              text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w900,
                color: palette.primary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _RelatedArticles extends StatelessWidget {
  const _RelatedArticles({required this.articles});

  final List<Article> articles;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Articole conexe',
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          const SizedBox(height: 12),
          for (final article in articles)
            ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(
                article.title,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontWeight: FontWeight.w800,
                  color: palette.textPrimary,
                ),
              ),
              trailing: Icon(
                Icons.chevron_right_rounded,
                color: palette.textSecondary,
              ),
              onTap: () => Navigator.of(context).pushReplacement(
                MaterialPageRoute<void>(
                  builder: (_) => ArticleDetailPage(article: article),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
