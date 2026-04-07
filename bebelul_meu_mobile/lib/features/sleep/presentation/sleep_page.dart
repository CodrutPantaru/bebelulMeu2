import 'dart:math' as math;

import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/domain/models/dashboard_activity.dart';
import 'package:flutter/material.dart';

class SleepPage extends StatefulWidget {
  const SleepPage({super.key});

  @override
  State<SleepPage> createState() => _SleepPageState();
}

class _SleepPageState extends State<SleepPage> {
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

    final child = controller.activeChild;
    final sleeps = child == null
        ? const <SleepEntry>[]
        : controller.sleepsForChild(child.id);
    final activeSleep =
        child == null ? null : controller.activeSleepForChild(child.id);
    final completedSleeps =
        sleeps.where((item) => !item.isActive).toList(growable: false);
    final todayTotal = _todayTotalHours(sleeps);
    final todayEntries = _todayEntries(sleeps);
    final averageSleep = _averageSleepHours(completedSleeps);
    final recommendedRange = child == null
        ? null
        : _recommendedSleepRange(_ageInMonths(child.birthDate));
    final weeklyBuckets = _lastSevenDays(sleeps);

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
                title: 'Somn',
                subtitle: child == null
                    ? 'Niciun copil selectat'
                    : 'Monitorizare somn pentru ${child.name}',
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
                          _TodayHero(
                            activeSleep: activeSleep,
                            todayTotalHours: todayTotal,
                            todayEntries: todayEntries,
                            recommendedRange: recommendedRange,
                            onToggleSleep: child == null
                                ? null
                                : () async {
                                    if (activeSleep != null) {
                                      await controller.stopSleep(child.id);
                                    } else {
                                      await controller.startSleep(child.id);
                                    }
                                    if (mounted) {
                                      setState(() {});
                                    }
                                  },
                          ),
                          const SizedBox(height: 18),
                          Wrap(
                            spacing: 12,
                            runSpacing: 12,
                            children: [
                              _SummaryCard(
                                title: 'Total azi',
                                value: _formatHours(todayTotal),
                                caption: '$todayEntries sesiuni',
                                icon: Icons.nights_stay_rounded,
                                accent: palette.primary,
                                softAccent: palette.primarySoft,
                              ),
                              _SummaryCard(
                                title: 'Media pe sesiune',
                                value: averageSleep == 0
                                    ? 'N/A'
                                    : _formatHours(averageSleep),
                                caption: 'Bazat pe sesiunile finalizate',
                                icon: Icons.auto_graph_rounded,
                                accent: palette.secondary,
                                softAccent: palette.secondarySoft,
                              ),
                              _SummaryCard(
                                title: 'Stare curenta',
                                value: activeSleep == null
                                    ? 'Treaz'
                                    : _relativeElapsed(activeSleep.startAt),
                                caption: activeSleep == null
                                    ? 'Nu exista somn activ'
                                    : 'Somn in desfasurare',
                                icon: activeSleep == null
                                    ? Icons.wb_sunny_outlined
                                    : Icons.bedtime_rounded,
                                accent: palette.warning,
                                softAccent: palette.warningSoft,
                              ),
                            ],
                          ),
                          const SizedBox(height: 20),
                          _SectionCard(
                            title: 'Ultimele 7 zile',
                            subtitle: 'Ore de somn agregate pe zi',
                            child: weeklyBuckets
                                    .every((item) => item.totalHours == 0)
                                ? const _EmptyTrendState()
                                : _WeeklySleepTrend(
                                    buckets: weeklyBuckets,
                                    accent: palette.primary,
                                  ),
                          ),
                          const SizedBox(height: 20),
                          _SectionCard(
                            title: 'Istoric recent',
                            subtitle: completedSleeps.isEmpty
                                ? 'Nu exista sesiuni finalizate'
                                : '${completedSleeps.length} sesiuni disponibile',
                            child: completedSleeps.isEmpty
                                ? const _EmptyHistoryState()
                                : Column(
                                    children: [
                                      for (var index = 0;
                                          index < completedSleeps.length;
                                          index++)
                                        _SleepHistoryCard(
                                          entry: completedSleeps[index],
                                          isLast: index ==
                                              completedSleeps.length - 1,
                                          onEdit: () => _openEditor(
                                            context,
                                            entry: completedSleeps[index],
                                          ),
                                          onDelete: () => _confirmDelete(
                                            context,
                                            completedSleeps[index],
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
                label: 'Adauga sesiune',
                onPressed: child == null ? null : () => _openEditor(context),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _openEditor(
    BuildContext context, {
    SleepEntry? entry,
  }) async {
    final controller = AppScope.of(context);
    final child = controller.activeChild;
    if (child == null) {
      return;
    }

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) {
        return _SleepEditorSheet(
          initialEntry: entry,
          onSubmitted: ({
            required DateTime startAt,
            required DateTime endAt,
            String? notes,
          }) async {
            if (entry == null) {
              await controller.addSleepSession(
                childId: child.id,
                startAt: startAt,
                endAt: endAt,
                notes: notes,
              );
            } else {
              await controller.updateSleepSession(
                id: entry.id,
                startAt: startAt,
                endAt: endAt,
                notes: notes,
              );
            }
          },
        );
      },
    );
  }

  Future<void> _confirmDelete(BuildContext context, SleepEntry entry) async {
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
            'Stergi sesiunea?',
            style: TextStyle(
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          content: Text(
            '${_dateLabel(entry.startAt)} • ${_timeLabel(entry.startAt)} - ${_timeLabel(entry.endAt!)}',
            style: TextStyle(color: palette.textSecondary),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: Text('Renunta',
                  style: TextStyle(color: palette.textSecondary)),
            ),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: palette.danger),
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: const Text('Sterge'),
            ),
          ],
        );
      },
    );

    if (confirmed == true && mounted) {
      await controller.deleteSleepSession(entry.id);
    }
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

class _TodayHero extends StatelessWidget {
  const _TodayHero({
    required this.activeSleep,
    required this.todayTotalHours,
    required this.todayEntries,
    required this.recommendedRange,
    required this.onToggleSleep,
  });

  final SleepEntry? activeSleep;
  final double todayTotalHours;
  final int todayEntries;
  final _SleepRange? recommendedRange;
  final VoidCallback? onToggleSleep;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final targetMax = recommendedRange?.maxHours ?? 14;
    final progress = (todayTotalHours / targetMax).clamp(0.0, 1.0);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(26),
        border: Border.all(color: palette.surfaceBorder),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.55),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Astazi',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.5,
                        color: palette.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      _formatHours(todayTotalHours),
                      style: TextStyle(
                        fontSize: 34,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      recommendedRange == null
                          ? '$todayEntries sesiuni azi'
                          : '$todayEntries sesiuni • recomandat ${recommendedRange!.minHours}-${recommendedRange!.maxHours}h',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                decoration: BoxDecoration(
                  color: palette.primarySoft,
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Column(
                  children: [
                    Icon(
                      activeSleep == null
                          ? Icons.bedtime_outlined
                          : Icons.bedtime_rounded,
                      color: palette.primary,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      activeSleep == null ? 'Treaz' : 'Doarme',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w900,
                        color: palette.primary,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 18),
          Container(
            height: 14,
            decoration: BoxDecoration(
              color: palette.backgroundGradient.first,
              borderRadius: BorderRadius.circular(999),
            ),
            child: FractionallySizedBox(
              alignment: Alignment.centerLeft,
              widthFactor: progress,
              child: Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(colors: palette.primaryGradient),
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
            ),
          ),
          const SizedBox(height: 18),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: onToggleSleep,
              style: FilledButton.styleFrom(
                backgroundColor:
                    activeSleep == null ? palette.primary : palette.warning,
                foregroundColor: palette.surface,
                padding: const EdgeInsets.symmetric(vertical: 15),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(18),
                ),
              ),
              icon: Icon(activeSleep == null
                  ? Icons.play_arrow_rounded
                  : Icons.stop_rounded),
              label: Text(
                activeSleep == null
                    ? 'Porneste somnul rapid'
                    : 'Opreste somnul (${_relativeElapsed(activeSleep!.startAt)})',
                style: const TextStyle(fontWeight: FontWeight.w900),
              ),
            ),
          ),
        ],
      ),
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
                fontSize: 24,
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

class _WeeklySleepTrend extends StatelessWidget {
  const _WeeklySleepTrend({
    required this.buckets,
    required this.accent,
  });

  final List<_SleepBucket> buckets;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    final maxValue = math
        .max(
          1,
          buckets.fold<double>(
              0, (max, item) => item.totalHours > max ? item.totalHours : max),
        )
        .toDouble();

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

  final _SleepBucket bucket;
  final double maxValue;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final heightFactor =
        bucket.totalHours == 0 ? 0.08 : bucket.totalHours / maxValue;

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          _formatHours(bucket.totalHours),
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

class _SleepHistoryCard extends StatelessWidget {
  const _SleepHistoryCard({
    required this.entry,
    required this.isLast,
    required this.onEdit,
    required this.onDelete,
  });

  final SleepEntry entry;
  final bool isLast;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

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
              color: palette.primarySoft,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Icon(Icons.bedtime_rounded, color: palette.primary),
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
                        '${_timeLabel(entry.startAt)} - ${_timeLabel(entry.endAt!)}',
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w900,
                          color: palette.textPrimary,
                        ),
                      ),
                    ),
                    Text(
                      _formatHours(entry.duration.inMinutes / 60),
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
                  _dateLabel(entry.startAt),
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: palette.textSecondary,
                  ),
                ),
                if ((entry.notes ?? '').trim().isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(
                    entry.notes!,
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
                style:
                    IconButton.styleFrom(backgroundColor: palette.primarySoft),
                icon: Icon(Icons.edit_rounded, color: palette.primary),
              ),
              const SizedBox(height: 8),
              IconButton(
                onPressed: onDelete,
                style:
                    IconButton.styleFrom(backgroundColor: palette.dangerSoft),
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
            Icon(Icons.auto_graph_rounded,
                size: 36, color: palette.textSecondary),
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
              child:
                  Icon(Icons.bedtime_rounded, size: 34, color: palette.primary),
            ),
            const SizedBox(height: 14),
            Text(
              'Nu exista sesiuni finalizate.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w800,
                color: palette.textPrimary,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'Adauga prima sesiune din butonul de mai jos.',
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
              style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15),
            ),
          ),
        ),
      ),
    );
  }
}

class _SleepEditorSheet extends StatefulWidget {
  const _SleepEditorSheet({
    required this.onSubmitted,
    this.initialEntry,
  });

  final SleepEntry? initialEntry;
  final Future<void> Function({
    required DateTime startAt,
    required DateTime endAt,
    String? notes,
  }) onSubmitted;

  @override
  State<_SleepEditorSheet> createState() => _SleepEditorSheetState();
}

class _SleepEditorSheetState extends State<_SleepEditorSheet> {
  late DateTime _startAt;
  late DateTime _endAt;
  final TextEditingController _notesController = TextEditingController();
  String? _errorText;
  bool _saving = false;

  bool get _isEditing => widget.initialEntry != null;

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    final initial = widget.initialEntry;
    _startAt = initial?.startAt ?? now.subtract(const Duration(hours: 2));
    _endAt = initial?.endAt ?? now;
    _notesController.text = initial?.notes ?? '';
  }

  @override
  void dispose() {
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
                    child: Text(
                      _isEditing ? 'Editeaza sesiunea' : 'Sesiune noua',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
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
              _DateTimeField(
                label: 'Inceput',
                value: _dateTimeFullLabel(_startAt),
                icon: Icons.schedule_rounded,
                onTap: _saving ? null : () => _pickDateTime(isStart: true),
              ),
              const SizedBox(height: 14),
              _DateTimeField(
                label: 'Sfarsit',
                value: _dateTimeFullLabel(_endAt),
                icon: Icons.alarm_on_rounded,
                onTap: _saving ? null : () => _pickDateTime(isStart: false),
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
                  errorText: _errorText,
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

  Future<void> _pickDateTime({required bool isStart}) async {
    final current = isStart ? _startAt : _endAt;
    final pickedDate = await showDatePicker(
      context: context,
      initialDate: current,
      firstDate: DateTime.now().subtract(const Duration(days: 3650)),
      lastDate: DateTime.now(),
    );
    if (pickedDate == null || !mounted) {
      return;
    }

    final pickedTime = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(current),
    );
    if (pickedTime == null) {
      return;
    }

    final combined = DateTime(
      pickedDate.year,
      pickedDate.month,
      pickedDate.day,
      pickedTime.hour,
      pickedTime.minute,
    );

    setState(() {
      if (isStart) {
        _startAt = combined;
      } else {
        _endAt = combined;
      }
    });
  }

  Future<void> _submit() async {
    if (!_endAt.isAfter(_startAt)) {
      setState(() => _errorText = 'Sfarsitul trebuie sa fie dupa inceput.');
      return;
    }

    setState(() {
      _saving = true;
      _errorText = null;
    });

    await widget.onSubmitted(
      startAt: _startAt,
      endAt: _endAt,
      notes: _notesController.text,
    );

    if (mounted) {
      Navigator.of(context).pop();
    }
  }
}

class _DateTimeField extends StatelessWidget {
  const _DateTimeField({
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

double _todayTotalHours(List<SleepEntry> items) {
  final now = DateTime.now();
  return items
      .where((item) => DateUtils.isSameDay(item.startAt, now))
      .fold<double>(
        0,
        (sum, item) => sum + item.duration.inMinutes / 60,
      );
}

int _todayEntries(List<SleepEntry> items) {
  final now = DateTime.now();
  return items.where((item) => DateUtils.isSameDay(item.startAt, now)).length;
}

double _averageSleepHours(List<SleepEntry> items) {
  if (items.isEmpty) {
    return 0;
  }
  final total =
      items.fold<double>(0, (sum, item) => sum + item.duration.inMinutes / 60);
  return total / items.length;
}

List<_SleepBucket> _lastSevenDays(List<SleepEntry> items) {
  final now = DateTime.now();
  final buckets = <_SleepBucket>[];

  for (var offset = 6; offset >= 0; offset--) {
    final day = DateUtils.dateOnly(now.subtract(Duration(days: offset)));
    final total = items
        .where((item) => DateUtils.isSameDay(item.startAt, day))
        .fold<double>(0, (sum, item) => sum + item.duration.inMinutes / 60);
    buckets.add(_SleepBucket(day: day, totalHours: total));
  }

  return buckets;
}

int _ageInMonths(DateTime birthDate) {
  final today = DateTime.now();
  final monthDelta =
      (today.year - birthDate.year) * 12 + today.month - birthDate.month;
  return monthDelta < 0 ? 0 : monthDelta;
}

_SleepRange _recommendedSleepRange(int ageInMonths) {
  if (ageInMonths <= 3) {
    return const _SleepRange(minHours: 14, maxHours: 17);
  }
  if (ageInMonths <= 6) {
    return const _SleepRange(minHours: 12, maxHours: 16);
  }
  if (ageInMonths <= 12) {
    return const _SleepRange(minHours: 12, maxHours: 15);
  }
  if (ageInMonths <= 24) {
    return const _SleepRange(minHours: 11, maxHours: 14);
  }
  return const _SleepRange(minHours: 10, maxHours: 13);
}

String _formatHours(double hours) {
  final whole = hours.floor();
  final minutes = ((hours - whole) * 60).round();
  if (whole == 0) {
    return '${minutes}m';
  }
  if (minutes == 0) {
    return '${whole}h';
  }
  return '${whole}h ${minutes}m';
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

String _timeLabel(DateTime date) {
  final hour = date.hour.toString().padLeft(2, '0');
  final minute = date.minute.toString().padLeft(2, '0');
  return '$hour:$minute';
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
  return '${date.day.toString().padLeft(2, '0')} $month ${date.year}';
}

String _dateTimeFullLabel(DateTime date) =>
    '${_dateLabel(date)} • ${_timeLabel(date)}';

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

class _SleepBucket {
  const _SleepBucket({
    required this.day,
    required this.totalHours,
  });

  final DateTime day;
  final double totalHours;
}

class _SleepRange {
  const _SleepRange({
    required this.minHours,
    required this.maxHours,
  });

  final int minHours;
  final int maxHours;
}
