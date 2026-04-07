import 'dart:math' as math;

import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/children/domain/models/child.dart';
import 'package:bebelul_meu_mobile/features/dashboard/domain/models/dashboard_activity.dart';
import 'package:flutter/material.dart';

enum _FeedingFilter {
  all,
  breastmilk,
  pumped,
  formula,
}

class FeedingPage extends StatefulWidget {
  const FeedingPage({
    super.key,
    this.initialType,
  });

  final FeedingType? initialType;

  @override
  State<FeedingPage> createState() => _FeedingPageState();
}

class _FeedingPageState extends State<FeedingPage> {
  late _FeedingFilter _selectedFilter;

  @override
  void initState() {
    super.initState();
    _selectedFilter = _filterFromType(widget.initialType);
  }

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;

    if (!controller.isReady) {
      return Scaffold(
        backgroundColor: palette.backgroundGradient.first,
        body: Center(
          child: CircularProgressIndicator(color: palette.primary),
        ),
      );
    }

    final activeChild = controller.activeChild;
    final allFeedings = activeChild == null
        ? const <FeedingEntry>[]
        : controller.feedingsForChild(activeChild.id);
    final visibleFeedings = _applyFilter(allFeedings, _selectedFilter);
    final todayTotal = _todayTotal(allFeedings, filter: _selectedFilter);
    final todaySessions = _todaySessions(allFeedings, filter: _selectedFilter);
    final formulaToday =
        _todayTotal(allFeedings, filter: _FeedingFilter.formula);
    final latest = visibleFeedings.isEmpty ? null : visibleFeedings.first;
    final averageInterval = _averageInterval(visibleFeedings);
    final dailyBuckets = _lastSevenDays(visibleFeedings);

    return Scaffold(
      backgroundColor: Colors.transparent,
      body: DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: palette.backgroundGradient,
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        child: SafeArea(
          bottom: false,
          child: Column(
            children: [
              _PageHeader(
                title: widget.initialType == FeedingType.formula
                    ? 'Lapte praf'
                    : 'Hranire',
                subtitle: activeChild == null
                    ? 'Niciun copil selectat'
                    : 'Jurnal alimentar pentru ${activeChild.name}',
                onBack: () => Navigator.of(context).maybePop(),
              ),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 980),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _ChildSwitcher(
                            children: controller.children,
                            activeChildId: activeChild?.id,
                            onSelected: controller.selectActiveChild,
                          ),
                          const SizedBox(height: 18),
                          _FilterSelector(
                            value: _selectedFilter,
                            onChanged: (value) => setState(() {
                              _selectedFilter = value;
                            }),
                          ),
                          const SizedBox(height: 18),
                          Wrap(
                            spacing: 12,
                            runSpacing: 12,
                            children: [
                              _SummaryCard(
                                title: 'Total azi',
                                value: '$todayTotal ml',
                                caption: '$todaySessions sesiuni',
                                icon: Icons.water_drop_rounded,
                                accent: palette.primary,
                                softAccent: palette.primarySoft,
                              ),
                              _SummaryCard(
                                title: 'Lapte praf azi',
                                value: '$formulaToday ml',
                                caption: 'Formula consumata azi',
                                icon: Icons.local_drink_rounded,
                                accent: palette.warning,
                                softAccent: palette.warningSoft,
                              ),
                              _SummaryCard(
                                title: 'Ultima masa',
                                value: latest == null
                                    ? 'Fara date'
                                    : _relativeElapsed(latest.occurredAt),
                                caption: latest == null
                                    ? 'Adauga prima inregistrare'
                                    : '${_typeLabel(latest.type)} • ${latest.volumeMl ?? 0} ml',
                                icon: Icons.schedule_rounded,
                                accent: palette.secondary,
                                softAccent: palette.secondarySoft,
                              ),
                              _SummaryCard(
                                title: 'Interval mediu',
                                value: averageInterval,
                                caption: 'Calculat din istoricul filtrat',
                                icon: Icons.timer_rounded,
                                accent: palette.tertiary,
                                softAccent: palette.tertiarySoft,
                              ),
                            ],
                          ),
                          const SizedBox(height: 20),
                          _SectionCard(
                            title: 'Ultimele 7 zile',
                            subtitle: 'Consum zilnic pentru filtrul selectat',
                            child:
                                dailyBuckets.every((item) => item.totalMl == 0)
                                    ? const _EmptyTrendState()
                                    : _WeeklyTrend(
                                        buckets: dailyBuckets,
                                        accent: _accentForFilter(
                                            palette, _selectedFilter),
                                      ),
                          ),
                          const SizedBox(height: 20),
                          _SectionCard(
                            title: 'Istoric',
                            subtitle: visibleFeedings.isEmpty
                                ? 'Nu exista inca inregistrari'
                                : '${visibleFeedings.length} inregistrari disponibile',
                            child: visibleFeedings.isEmpty
                                ? const _EmptyHistoryState()
                                : Column(
                                    children: [
                                      for (var index = 0;
                                          index < visibleFeedings.length;
                                          index++)
                                        _FeedingHistoryCard(
                                          item: visibleFeedings[index],
                                          isLast: index ==
                                              visibleFeedings.length - 1,
                                          onEdit: () => _openEditor(
                                            context,
                                            entry: visibleFeedings[index],
                                          ),
                                          onDelete: () => _confirmDelete(
                                            context,
                                            visibleFeedings[index],
                                          ),
                                        ),
                                    ],
                                  ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              _BottomActionBar(
                label: 'Adauga hranire',
                onPressed:
                    activeChild == null ? null : () => _openEditor(context),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _openEditor(
    BuildContext context, {
    FeedingEntry? entry,
  }) async {
    final controller = AppScope.of(context);
    final activeChild = controller.activeChild;
    if (activeChild == null) {
      return;
    }

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) {
        return _FeedingEditorSheet(
          child: activeChild,
          initialEntry: entry,
          initialType: entry?.type ?? _typeFromFilter(_selectedFilter),
          onSubmitted: ({
            required FeedingType type,
            required int volumeMl,
            required DateTime occurredAt,
            String? notes,
          }) async {
            if (entry == null) {
              await controller.addFeeding(
                childId: activeChild.id,
                type: type,
                volumeMl: volumeMl,
                occurredAt: occurredAt,
                notes: notes,
              );
            } else {
              await controller.updateFeeding(
                id: entry.id,
                type: type,
                volumeMl: volumeMl,
                occurredAt: occurredAt,
                notes: notes,
              );
            }

            if (mounted) {
              setState(() {
                _selectedFilter = _filterFromType(type);
              });
            }
          },
        );
      },
    );
  }

  Future<void> _confirmDelete(BuildContext context, FeedingEntry entry) async {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          backgroundColor: palette.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
            side: BorderSide(color: palette.surfaceBorder),
          ),
          title: Text(
            'Stergi inregistrarea?',
            style: TextStyle(
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          content: Text(
            '${_typeLabel(entry.type)} • ${entry.volumeMl ?? 0} ml',
            style: TextStyle(color: palette.textSecondary),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: Text(
                'Renunta',
                style: TextStyle(color: palette.textSecondary),
              ),
            ),
            FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: palette.danger,
              ),
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: const Text('Sterge'),
            ),
          ],
        );
      },
    );

    if (confirmed == true && mounted) {
      await controller.deleteFeeding(entry.id);
    }
  }

  List<FeedingEntry> _applyFilter(
    List<FeedingEntry> items,
    _FeedingFilter filter,
  ) {
    if (filter == _FeedingFilter.all) {
      return items;
    }

    final type = _typeFromFilter(filter);
    return items.where((item) => item.type == type).toList(growable: false);
  }

  int _todayTotal(
    List<FeedingEntry> items, {
    required _FeedingFilter filter,
  }) {
    final filtered = _applyFilter(items, filter);
    return filtered
        .where((item) => DateUtils.isSameDay(item.occurredAt, DateTime.now()))
        .fold<int>(0, (sum, item) => sum + (item.volumeMl ?? 0));
  }

  int _todaySessions(
    List<FeedingEntry> items, {
    required _FeedingFilter filter,
  }) {
    final filtered = _applyFilter(items, filter);
    return filtered
        .where((item) => DateUtils.isSameDay(item.occurredAt, DateTime.now()))
        .length;
  }

  String _averageInterval(List<FeedingEntry> items) {
    if (items.length < 2) {
      return 'N/A';
    }

    final ordered = [...items]
      ..sort((left, right) => left.occurredAt.compareTo(right.occurredAt));
    var totalMinutes = 0;
    for (var index = 1; index < ordered.length; index++) {
      totalMinutes += ordered[index]
          .occurredAt
          .difference(ordered[index - 1].occurredAt)
          .inMinutes;
    }

    final average = totalMinutes ~/ (ordered.length - 1);
    if (average < 60) {
      return '$average min';
    }

    final hours = average ~/ 60;
    final minutes = average % 60;
    if (minutes == 0) {
      return '$hours h';
    }
    return '$hours h $minutes m';
  }

  List<_DailyBucket> _lastSevenDays(List<FeedingEntry> items) {
    final now = DateTime.now();
    final buckets = <_DailyBucket>[];

    for (var offset = 6; offset >= 0; offset--) {
      final day = DateUtils.dateOnly(now.subtract(Duration(days: offset)));
      final total = items
          .where((item) => DateUtils.isSameDay(item.occurredAt, day))
          .fold<int>(0, (sum, item) => sum + (item.volumeMl ?? 0));
      buckets.add(
        _DailyBucket(
          day: day,
          totalMl: total,
        ),
      );
    }

    return buckets;
  }

  _FeedingFilter _filterFromType(FeedingType? type) {
    return switch (type) {
      FeedingType.breastmilk => _FeedingFilter.breastmilk,
      FeedingType.pumped => _FeedingFilter.pumped,
      FeedingType.formula => _FeedingFilter.formula,
      null => _FeedingFilter.all,
    };
  }

  FeedingType _typeFromFilter(_FeedingFilter filter) {
    return switch (filter) {
      _FeedingFilter.all => FeedingType.breastmilk,
      _FeedingFilter.breastmilk => FeedingType.breastmilk,
      _FeedingFilter.pumped => FeedingType.pumped,
      _FeedingFilter.formula => FeedingType.formula,
    };
  }
}

class _PageHeader extends StatelessWidget {
  const _PageHeader({
    required this.title,
    required this.subtitle,
    required this.onBack,
  });

  final String title;
  final String subtitle;
  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 8),
      child: Row(
        children: [
          IconButton(
            onPressed: onBack,
            style: IconButton.styleFrom(
              backgroundColor: palette.surface,
              side: BorderSide(color: palette.surfaceBorder),
            ),
            icon: Icon(Icons.arrow_back_rounded, color: palette.textPrimary),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  subtitle,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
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

class _ChildSwitcher extends StatelessWidget {
  const _ChildSwitcher({
    required this.children,
    required this.activeChildId,
    required this.onSelected,
  });

  final List<Child> children;
  final String? activeChildId;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return _SectionCard(
      title: 'Copii',
      subtitle: 'Schimba rapid jurnalul copilului activ',
      child: Wrap(
        spacing: 10,
        runSpacing: 10,
        children: children.map((child) {
          final isSelected = child.id == activeChildId;
          final fill = isSelected ? palette.primarySoft : palette.surface;
          final border = isSelected ? palette.primary : palette.surfaceBorder;
          final fg = isSelected ? palette.primary : palette.textSecondary;

          return InkWell(
            borderRadius: BorderRadius.circular(18),
            onTap: () => onSelected(child.id),
            child: Ink(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              decoration: BoxDecoration(
                color: fill,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: border),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  CircleAvatar(
                    radius: 18,
                    backgroundColor:
                        isSelected ? palette.primary : palette.tertiarySoft,
                    child: Text(
                      child.name.characters.first.toUpperCase(),
                      style: TextStyle(
                        fontWeight: FontWeight.w900,
                        color: isSelected ? palette.surface : palette.tertiary,
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Text(
                    child.name,
                    style: TextStyle(
                      fontWeight: FontWeight.w800,
                      color: fg,
                    ),
                  ),
                ],
              ),
            ),
          );
        }).toList(growable: false),
      ),
    );
  }
}

class _FilterSelector extends StatelessWidget {
  const _FilterSelector({
    required this.value,
    required this.onChanged,
  });

  final _FeedingFilter value;
  final ValueChanged<_FeedingFilter> onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final items = [
      (_FeedingFilter.all, 'Toate', Icons.apps_rounded),
      (_FeedingFilter.breastmilk, 'Lapte matern', Icons.favorite_rounded),
      (_FeedingFilter.pumped, 'Lapte muls', Icons.water_drop_rounded),
      (_FeedingFilter.formula, 'Formula', Icons.local_drink_rounded),
    ];

    return Wrap(
      spacing: 10,
      runSpacing: 10,
      children: items.map((item) {
        final selected = item.$1 == value;
        final accent = _accentForFilter(palette, item.$1);
        final soft = _softAccentForFilter(palette, item.$1);

        return InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () => onChanged(item.$1),
          child: Ink(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              color: selected ? soft : palette.surface,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: selected ? accent : palette.surfaceBorder,
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  item.$3,
                  size: 18,
                  color: selected ? accent : palette.textSecondary,
                ),
                const SizedBox(width: 8),
                Text(
                  item.$2,
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    color: selected ? accent : palette.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        );
      }).toList(growable: false),
    );
  }
}

class _SummaryCard extends StatelessWidget {
  const _SummaryCard({
    required this.title,
    required this.value,
    required this.caption,
    required this.icon,
    required this.accent,
    required this.softAccent,
  });

  final String title;
  final String value;
  final String caption;
  final IconData icon;
  final Color accent;
  final Color softAccent;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return SizedBox(
      width: 220,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: palette.surface,
          borderRadius: BorderRadius.circular(22),
          border: Border.all(color: palette.surfaceBorder),
          boxShadow: [
            BoxShadow(
              color: palette.surfaceShadow.withValues(alpha: 0.5),
              blurRadius: 14,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: softAccent,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Icon(icon, color: accent),
            ),
            const SizedBox(height: 14),
            Text(
              title,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.4,
                color: palette.textSecondary,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              value,
              style: TextStyle(
                fontSize: 26,
                fontWeight: FontWeight.w900,
                color: palette.textPrimary,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              caption,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: palette.textSecondary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SectionCard extends StatelessWidget {
  const _SectionCard({
    required this.title,
    required this.subtitle,
    required this.child,
  });

  final String title;
  final String subtitle;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: palette.surfaceBorder),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.48),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            subtitle,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 16),
          child,
        ],
      ),
    );
  }
}

class _WeeklyTrend extends StatelessWidget {
  const _WeeklyTrend({
    required this.buckets,
    required this.accent,
  });

  final List<_DailyBucket> buckets;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    final maxValue = math.max(
      1,
      buckets.fold<int>(
          0, (max, item) => item.totalMl > max ? item.totalMl : max),
    );

    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        for (var index = 0; index < buckets.length; index++) ...[
          Expanded(
            child: _TrendBar(
              bucket: buckets[index],
              maxValue: maxValue,
              accent: accent,
            ),
          ),
          if (index != buckets.length - 1) const SizedBox(width: 10),
        ],
      ],
    );
  }
}

class _TrendBar extends StatelessWidget {
  const _TrendBar({
    required this.bucket,
    required this.maxValue,
    required this.accent,
  });

  final _DailyBucket bucket;
  final int maxValue;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final heightFactor = bucket.totalMl == 0 ? 0.08 : bucket.totalMl / maxValue;

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          '${bucket.totalMl}',
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            color: palette.textSecondary,
          ),
        ),
        const SizedBox(height: 8),
        Container(
          height: 132,
          decoration: BoxDecoration(
            color: palette.backgroundGradient.first,
            borderRadius: BorderRadius.circular(16),
          ),
          alignment: Alignment.bottomCenter,
          padding: const EdgeInsets.all(8),
          child: FractionallySizedBox(
            heightFactor: heightFactor.clamp(0.08, 1.0),
            widthFactor: 1,
            child: Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    accent.withValues(alpha: 0.65),
                    accent,
                  ],
                ),
                borderRadius: BorderRadius.circular(12),
              ),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          _dayLabel(bucket.day),
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            color: palette.textSecondary,
          ),
        ),
      ],
    );
  }
}

class _FeedingHistoryCard extends StatelessWidget {
  const _FeedingHistoryCard({
    required this.item,
    required this.isLast,
    required this.onEdit,
    required this.onDelete,
  });

  final FeedingEntry item;
  final bool isLast;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final accent = _accentForType(palette, item.type);
    final soft = _softAccentForType(palette, item.type);

    return Container(
      margin: EdgeInsets.only(bottom: isLast ? 0 : 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: palette.backgroundGradient.first,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: soft,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Icon(_iconForType(item.type), color: accent),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        '${item.volumeMl ?? 0} ml • ${_typeLabel(item.type)}',
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w900,
                          color: palette.textPrimary,
                        ),
                      ),
                    ),
                    Text(
                      _clockLabel(item.occurredAt),
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  _dateTimeLabel(item.occurredAt),
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: palette.textSecondary,
                  ),
                ),
                if ((item.notes ?? '').trim().isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(
                    item.notes!,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: palette.textPrimary,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 12),
          Column(
            children: [
              IconButton(
                onPressed: onEdit,
                style: IconButton.styleFrom(
                  backgroundColor: palette.primarySoft,
                ),
                icon: Icon(Icons.edit_rounded, color: palette.primary),
              ),
              const SizedBox(height: 8),
              IconButton(
                onPressed: onDelete,
                style: IconButton.styleFrom(
                  backgroundColor: palette.dangerSoft,
                ),
                icon: Icon(Icons.delete_outline_rounded, color: palette.danger),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _EmptyTrendState extends StatelessWidget {
  const _EmptyTrendState();

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 26),
        child: Column(
          children: [
            Icon(
              Icons.insights_rounded,
              size: 36,
              color: palette.textSecondary,
            ),
            const SizedBox(height: 10),
            Text(
              'Nu exista inca suficient istoric pentru grafic.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontWeight: FontWeight.w700,
                color: palette.textSecondary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _EmptyHistoryState extends StatelessWidget {
  const _EmptyHistoryState();

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 28),
        child: Column(
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: palette.primarySoft,
                borderRadius: BorderRadius.circular(22),
              ),
              child: Icon(
                Icons.local_drink_rounded,
                size: 34,
                color: palette.primary,
              ),
            ),
            const SizedBox(height: 14),
            Text(
              'Nicio inregistrare pentru filtrul selectat.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w800,
                color: palette.textPrimary,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'Adauga prima hranire din butonul de mai jos.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: palette.textSecondary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _BottomActionBar extends StatelessWidget {
  const _BottomActionBar({
    required this.label,
    required this.onPressed,
  });

  final String label;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      padding: const EdgeInsets.fromLTRB(20, 14, 20, 14),
      decoration: BoxDecoration(
        color: palette.surface,
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.75),
            blurRadius: 18,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          width: double.infinity,
          child: FilledButton.icon(
            onPressed: onPressed,
            style: FilledButton.styleFrom(
              backgroundColor: palette.primary,
              foregroundColor: palette.surface,
              padding: const EdgeInsets.symmetric(vertical: 16),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(18),
              ),
            ),
            icon: const Icon(Icons.add_rounded),
            label: Text(
              label,
              style: const TextStyle(
                fontWeight: FontWeight.w900,
                fontSize: 15,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _FeedingEditorSheet extends StatefulWidget {
  const _FeedingEditorSheet({
    required this.child,
    required this.onSubmitted,
    this.initialEntry,
    required this.initialType,
  });

  final Child child;
  final FeedingEntry? initialEntry;
  final FeedingType initialType;
  final Future<void> Function({
    required FeedingType type,
    required int volumeMl,
    required DateTime occurredAt,
    String? notes,
  }) onSubmitted;

  @override
  State<_FeedingEditorSheet> createState() => _FeedingEditorSheetState();
}

class _FeedingEditorSheetState extends State<_FeedingEditorSheet> {
  late FeedingType _selectedType;
  late DateTime _selectedDate;
  late TimeOfDay _selectedTime;
  final TextEditingController _volumeController = TextEditingController();
  final TextEditingController _notesController = TextEditingController();
  String? _errorText;
  bool _saving = false;

  bool get _isEditing => widget.initialEntry != null;

  @override
  void initState() {
    super.initState();
    _selectedType = widget.initialEntry?.type ?? widget.initialType;
    final initialDate = widget.initialEntry?.occurredAt ?? DateTime.now();
    _selectedDate = DateUtils.dateOnly(initialDate);
    _selectedTime = TimeOfDay.fromDateTime(initialDate);
    _volumeController.text = widget.initialEntry?.volumeMl?.toString() ?? '';
    _notesController.text = widget.initialEntry?.notes ?? '';
  }

  @override
  void dispose() {
    _volumeController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final keyboardInset = MediaQuery.of(context).viewInsets.bottom;

    return Padding(
      padding: EdgeInsets.fromLTRB(12, 12, 12, keyboardInset + 12),
      child: Material(
        color: palette.surface,
        borderRadius: BorderRadius.circular(28),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(18, 18, 18, 18),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _isEditing ? 'Editeaza hranirea' : 'Hranire noua',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w900,
                            color: palette.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Copil selectat: ${widget.child.name}',
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                            color: palette.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.of(context).pop(),
                    icon:
                        Icon(Icons.close_rounded, color: palette.textSecondary),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              _EditorTypeSelector(
                value: _selectedType,
                onChanged: (value) => setState(() => _selectedType = value),
              ),
              const SizedBox(height: 16),
              const _SheetLabel(label: 'Cantitate (ml)'),
              const SizedBox(height: 8),
              TextField(
                controller: _volumeController,
                keyboardType: TextInputType.number,
                decoration: _inputDecoration(
                  context,
                  hintText: _volumeHint(_selectedType),
                  errorText: _errorText,
                ),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: _PickerField(
                      label: 'Data',
                      value: _dateLabel(_selectedDate),
                      icon: Icons.calendar_month_rounded,
                      onTap: _saving ? null : _pickDate,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _PickerField(
                      label: 'Ora',
                      value: _selectedTime.format(context),
                      icon: Icons.schedule_rounded,
                      onTap: _saving ? null : _pickTime,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              const _SheetLabel(label: 'Note'),
              const SizedBox(height: 8),
              TextField(
                controller: _notesController,
                minLines: 2,
                maxLines: 3,
                decoration: _inputDecoration(
                  context,
                  hintText: 'Optional',
                ),
              ),
              const SizedBox(height: 18),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: _saving ? null : _submit,
                  style: FilledButton.styleFrom(
                    backgroundColor: palette.primary,
                    foregroundColor: palette.surface,
                    padding: const EdgeInsets.symmetric(vertical: 15),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                  ),
                  child: _saving
                      ? SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: palette.surface,
                          ),
                        )
                      : Text(
                          _isEditing ? 'Actualizeaza' : 'Salveaza',
                          style: const TextStyle(fontWeight: FontWeight.w900),
                        ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _pickDate() async {
    final pickedDate = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: widget.child.birthDate,
      lastDate: DateTime.now(),
    );

    if (pickedDate != null) {
      setState(() => _selectedDate = DateUtils.dateOnly(pickedDate));
    }
  }

  Future<void> _pickTime() async {
    final pickedTime = await showTimePicker(
      context: context,
      initialTime: _selectedTime,
    );

    if (pickedTime != null) {
      setState(() => _selectedTime = pickedTime);
    }
  }

  Future<void> _submit() async {
    final volume = int.tryParse(_volumeController.text.trim());
    if (volume == null || volume <= 0) {
      setState(() => _errorText = 'Introdu o cantitate valida.');
      return;
    }

    final combinedDate = DateTime(
      _selectedDate.year,
      _selectedDate.month,
      _selectedDate.day,
      _selectedTime.hour,
      _selectedTime.minute,
    );
    if (combinedDate.isBefore(widget.child.birthDate) ||
        combinedDate.isAfter(DateTime.now().add(const Duration(minutes: 1)))) {
      setState(() => _errorText = 'Data si ora trebuie sa fie valide.');
      return;
    }

    setState(() {
      _saving = true;
      _errorText = null;
    });

    await widget.onSubmitted(
      type: _selectedType,
      volumeMl: volume,
      occurredAt: combinedDate,
      notes: _notesController.text,
    );

    if (mounted) {
      Navigator.of(context).pop();
    }
  }
}

class _EditorTypeSelector extends StatelessWidget {
  const _EditorTypeSelector({
    required this.value,
    required this.onChanged,
  });

  final FeedingType value;
  final ValueChanged<FeedingType> onChanged;

  @override
  Widget build(BuildContext context) {
    final items = [
      (FeedingType.breastmilk, 'Matern', Icons.favorite_rounded),
      (FeedingType.pumped, 'Muls', Icons.water_drop_rounded),
      (FeedingType.formula, 'Formula', Icons.local_drink_rounded),
    ];

    return Row(
      children: [
        for (var index = 0; index < items.length; index++) ...[
          Expanded(
            child: _TypeButton(
              selected: items[index].$1 == value,
              label: items[index].$2,
              icon: items[index].$3,
              onTap: () => onChanged(items[index].$1),
            ),
          ),
          if (index != items.length - 1) const SizedBox(width: 10),
        ],
      ],
    );
  }
}

class _TypeButton extends StatelessWidget {
  const _TypeButton({
    required this.selected,
    required this.label,
    required this.icon,
    required this.onTap,
  });

  final bool selected;
  final String label;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return InkWell(
      borderRadius: BorderRadius.circular(18),
      onTap: onTap,
      child: Ink(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
        decoration: BoxDecoration(
          color:
              selected ? palette.primarySoft : palette.backgroundGradient.first,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: selected ? palette.primary : palette.surfaceBorder,
          ),
        ),
        child: Column(
          children: [
            Icon(
              icon,
              color: selected ? palette.primary : palette.textSecondary,
            ),
            const SizedBox(height: 6),
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: selected ? palette.primary : palette.textSecondary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PickerField extends StatelessWidget {
  const _PickerField({
    required this.label,
    required this.value,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final String value;
  final IconData icon;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SheetLabel(label: label),
        const SizedBox(height: 8),
        InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: Ink(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
            decoration: BoxDecoration(
              color: palette.backgroundGradient.first,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: palette.surfaceBorder),
            ),
            child: Row(
              children: [
                Icon(icon, color: palette.primary),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    value,
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: palette.textPrimary,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _SheetLabel extends StatelessWidget {
  const _SheetLabel({
    required this.label,
  });

  final String label;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Text(
      label,
      style: TextStyle(
        fontSize: 12,
        fontWeight: FontWeight.w900,
        letterSpacing: 0.4,
        color: palette.textSecondary,
      ),
    );
  }
}

InputDecoration _inputDecoration(
  BuildContext context, {
  required String hintText,
  String? errorText,
}) {
  final palette = context.dashboardPalette;

  return InputDecoration(
    hintText: hintText,
    errorText: errorText,
    filled: true,
    fillColor: palette.backgroundGradient.first,
    border: OutlineInputBorder(
      borderRadius: BorderRadius.circular(16),
      borderSide: BorderSide(color: palette.surfaceBorder),
    ),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(16),
      borderSide: BorderSide(color: palette.surfaceBorder),
    ),
    focusedBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(16),
      borderSide: BorderSide(color: palette.primary, width: 1.5),
    ),
  );
}

String _typeLabel(FeedingType type) {
  return switch (type) {
    FeedingType.breastmilk => 'Lapte matern',
    FeedingType.pumped => 'Lapte muls',
    FeedingType.formula => 'Formula',
  };
}

IconData _iconForType(FeedingType type) {
  return switch (type) {
    FeedingType.breastmilk => Icons.favorite_rounded,
    FeedingType.pumped => Icons.water_drop_rounded,
    FeedingType.formula => Icons.local_drink_rounded,
  };
}

String _volumeHint(FeedingType type) {
  return switch (type) {
    FeedingType.breastmilk => 'ex. 120',
    FeedingType.pumped => 'ex. 90',
    FeedingType.formula => 'ex. 150',
  };
}

Color _accentForType(DashboardPalette palette, FeedingType type) {
  return switch (type) {
    FeedingType.breastmilk => palette.primary,
    FeedingType.pumped => palette.secondary,
    FeedingType.formula => palette.warning,
  };
}

Color _softAccentForType(DashboardPalette palette, FeedingType type) {
  return switch (type) {
    FeedingType.breastmilk => palette.primarySoft,
    FeedingType.pumped => palette.secondarySoft,
    FeedingType.formula => palette.warningSoft,
  };
}

Color _accentForFilter(DashboardPalette palette, _FeedingFilter filter) {
  return switch (filter) {
    _FeedingFilter.all => palette.primary,
    _FeedingFilter.breastmilk => palette.primary,
    _FeedingFilter.pumped => palette.secondary,
    _FeedingFilter.formula => palette.warning,
  };
}

Color _softAccentForFilter(DashboardPalette palette, _FeedingFilter filter) {
  return switch (filter) {
    _FeedingFilter.all => palette.primarySoft,
    _FeedingFilter.breastmilk => palette.primarySoft,
    _FeedingFilter.pumped => palette.secondarySoft,
    _FeedingFilter.formula => palette.warningSoft,
  };
}

String _relativeElapsed(DateTime timestamp) {
  final delta = DateTime.now().difference(timestamp);
  if (delta.inMinutes < 1) {
    return 'Acum';
  }
  if (delta.inHours < 1) {
    return '${delta.inMinutes} min';
  }
  final minutes = delta.inMinutes % 60;
  if (minutes == 0) {
    return '${delta.inHours}h';
  }
  return '${delta.inHours}h ${minutes}m';
}

String _clockLabel(DateTime date) {
  final hour = date.hour.toString().padLeft(2, '0');
  final minute = date.minute.toString().padLeft(2, '0');
  return '$hour:$minute';
}

String _dateTimeLabel(DateTime date) {
  final month = switch (date.month) {
    1 => 'ian',
    2 => 'feb',
    3 => 'mar',
    4 => 'apr',
    5 => 'mai',
    6 => 'iun',
    7 => 'iul',
    8 => 'aug',
    9 => 'sep',
    10 => 'oct',
    11 => 'nov',
    _ => 'dec',
  };
  return '${date.day.toString().padLeft(2, '0')} $month ${date.year}';
}

String _dayLabel(DateTime date) {
  return switch (date.weekday) {
    DateTime.monday => 'Lun',
    DateTime.tuesday => 'Mar',
    DateTime.wednesday => 'Mie',
    DateTime.thursday => 'Joi',
    DateTime.friday => 'Vin',
    DateTime.saturday => 'Sam',
    _ => 'Dum',
  };
}

String _dateLabel(DateTime date) {
  final month = switch (date.month) {
    1 => 'ian',
    2 => 'feb',
    3 => 'mar',
    4 => 'apr',
    5 => 'mai',
    6 => 'iun',
    7 => 'iul',
    8 => 'aug',
    9 => 'sep',
    10 => 'oct',
    11 => 'nov',
    _ => 'dec',
  };
  return '${date.day} $month ${date.year}';
}

class _DailyBucket {
  const _DailyBucket({
    required this.day,
    required this.totalMl,
  });

  final DateTime day;
  final int totalMl;
}
