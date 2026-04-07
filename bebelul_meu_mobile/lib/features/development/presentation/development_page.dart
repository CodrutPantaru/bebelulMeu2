import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/development/domain/models/development_entry.dart';
import 'package:flutter/material.dart';

class DevelopmentPage extends StatefulWidget {
  const DevelopmentPage({super.key});

  @override
  State<DevelopmentPage> createState() => _DevelopmentPageState();
}

class _DevelopmentPageState extends State<DevelopmentPage> {
  late AgeRange _selectedRange;

  @override
  void initState() {
    super.initState();
    _selectedRange = developmentAgeRanges.first;
  }

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;
    if (!controller.isReady) {
      return Scaffold(
        backgroundColor: palette.backgroundGradient.first,
        body: Center(child: CircularProgressIndicator(color: palette.primary)),
      );
    }

    final child = controller.activeChild;
    final ageMonths = child == null ? 0 : _ageMonths(child.birthDate);
    final range = _rangeForAge(ageMonths);
    if (_selectedRange != range && mounted) {
      _selectedRange = range;
    }

    final childMilestones = child == null
        ? const <ChildMilestoneEntry>[]
        : controller.milestonesForChild(child.id);
    final rangedMilestones = developmentMilestones
        .where(
          (item) =>
              item.ageMonths >= _selectedRange.minMonths &&
              item.ageMonths <= _selectedRange.maxMonths,
        )
        .toList(growable: false);
    final completed = childMilestones.where((item) => item.isCompleted).length;
    final rangeCompleted = rangedMilestones.where((milestone) {
      for (final entry in childMilestones) {
        if (entry.milestoneId == milestone.id && entry.isCompleted) {
          return true;
        }
      }
      return false;
    }).length;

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
              _Header(
                title: 'Dezvoltare',
                subtitle: child == null
                    ? 'Niciun copil selectat'
                    : 'Repere de dezvoltare pentru ${child.name}',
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
                          _Hero(
                            total: childMilestones.length,
                            completed: completed,
                            ageMonths: ageMonths,
                          ),
                          const SizedBox(height: 18),
                          _RangeSelector(
                            value: _selectedRange,
                            onChanged: (value) =>
                                setState(() => _selectedRange = value),
                          ),
                          const SizedBox(height: 18),
                          _Section(
                            title: 'Progres pe interval',
                            subtitle:
                                '$rangeCompleted din ${rangedMilestones.length} repere bifate',
                            child: LinearProgressIndicator(
                              value: rangedMilestones.isEmpty
                                  ? 0
                                  : rangeCompleted / rangedMilestones.length,
                              minHeight: 10,
                            ),
                          ),
                          const SizedBox(height: 18),
                          _Section(
                            title: 'Repere',
                            subtitle: _selectedRange.label,
                            child: rangedMilestones.isEmpty
                                ? const Center(
                                    child: Text(
                                        'Nu exista repere in acest interval.'))
                                : Column(
                                    children: [
                                      for (var index = 0;
                                          index < rangedMilestones.length;
                                          index++)
                                        _MilestoneTile(
                                          milestone: rangedMilestones[index],
                                          record: _findRecord(
                                            childMilestones,
                                            rangedMilestones[index].id,
                                          ),
                                          isLast: index ==
                                              rangedMilestones.length - 1,
                                          onToggle: child == null
                                              ? null
                                              : () => controller
                                                      .toggleDevelopmentMilestone(
                                                    childId: child.id,
                                                    milestoneId:
                                                        rangedMilestones[index]
                                                            .id,
                                                  ),
                                          onNotes: child == null
                                              ? null
                                              : () => _editNotes(
                                                    context,
                                                    child.id,
                                                    rangedMilestones[index].id,
                                                    _findRecord(
                                                      childMilestones,
                                                      rangedMilestones[index]
                                                          .id,
                                                    )?.notes,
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
            ],
          ),
        ),
      ),
    );
  }

  ChildMilestoneEntry? _findRecord(
    List<ChildMilestoneEntry> items,
    String milestoneId,
  ) {
    for (final item in items) {
      if (item.milestoneId == milestoneId) {
        return item;
      }
    }
    return null;
  }

  Future<void> _editNotes(
    BuildContext context,
    String childId,
    String milestoneId,
    String? currentNotes,
  ) async {
    final controller = AppScope.of(context);
    final textController = TextEditingController(text: currentNotes ?? '');
    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) {
        return Padding(
          padding: EdgeInsets.fromLTRB(
            12,
            12,
            12,
            MediaQuery.of(sheetContext).viewInsets.bottom + 12,
          ),
          child: Material(
            borderRadius: BorderRadius.circular(24),
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextField(
                    controller: textController,
                    minLines: 3,
                    maxLines: 5,
                    decoration: const InputDecoration(labelText: 'Note'),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: () => Navigator.of(sheetContext).pop(true),
                      child: const Text('Salveaza'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
    if (saved == true) {
      await controller.updateDevelopmentNotes(
        childId: childId,
        milestoneId: milestoneId,
        notes: textController.text,
      );
    }
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.title, required this.subtitle});
  final String title;
  final String subtitle;
  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 8),
      child: Row(
        children: [
          IconButton(
            onPressed: () => Navigator.of(context).maybePop(),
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
                Text(title,
                    style: TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary)),
                Text(subtitle,
                    style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: palette.textSecondary)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Hero extends StatelessWidget {
  const _Hero({
    required this.total,
    required this.completed,
    required this.ageMonths,
  });
  final int total;
  final int completed;
  final int ageMonths;
  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final progress = total == 0 ? 0.0 : completed / total;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Progres general',
              style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.4,
                  color: palette.textSecondary)),
          const SizedBox(height: 8),
          Text('$completed / $total',
              style: TextStyle(
                  fontSize: 32,
                  fontWeight: FontWeight.w900,
                  color: palette.textPrimary)),
          Text('$ageMonths luni • ${(progress * 100).round()}% complet',
              style: TextStyle(
                  fontWeight: FontWeight.w700, color: palette.textSecondary)),
          const SizedBox(height: 14),
          LinearProgressIndicator(value: progress, minHeight: 10),
        ],
      ),
    );
  }
}

class _RangeSelector extends StatelessWidget {
  const _RangeSelector({required this.value, required this.onChanged});
  final AgeRange value;
  final ValueChanged<AgeRange> onChanged;
  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 10,
      runSpacing: 10,
      children: [
        for (final range in developmentAgeRanges)
          ChoiceChip(
            label: Text(range.label),
            selected: value == range,
            onSelected: (_) => onChanged(range),
          ),
      ],
    );
  }
}

class _Section extends StatelessWidget {
  const _Section({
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
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title,
              style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: palette.textPrimary)),
          Text(subtitle,
              style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: palette.textSecondary)),
          const SizedBox(height: 16),
          child,
        ],
      ),
    );
  }
}

class _MilestoneTile extends StatelessWidget {
  const _MilestoneTile({
    required this.milestone,
    required this.record,
    required this.isLast,
    required this.onToggle,
    required this.onNotes,
  });
  final DevelopmentMilestone milestone;
  final ChildMilestoneEntry? record;
  final bool isLast;
  final VoidCallback? onToggle;
  final VoidCallback? onNotes;
  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final categoryColor = _categoryColor(palette, milestone.category);
    return Padding(
      padding: EdgeInsets.only(bottom: isLast ? 0 : 12),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: palette.backgroundGradient.first,
          borderRadius: BorderRadius.circular(22),
          border: Border.all(color: palette.surfaceBorder),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(milestone.title,
                            style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w900,
                                color: palette.textPrimary)),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 10, vertical: 6),
                        decoration: BoxDecoration(
                          color: categoryColor.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          _categoryLabel(milestone.category),
                          style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w900,
                              color: categoryColor),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '${milestone.ageMonths} luni • ${milestone.description}',
                    style: TextStyle(
                        fontWeight: FontWeight.w600,
                        color: palette.textSecondary),
                  ),
                  if (milestone.tips.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Text(
                      milestone.tips.join(' • '),
                      style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: palette.textSecondary),
                    ),
                  ],
                  if ((record?.notes ?? '').trim().isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Text(
                      record!.notes!,
                      style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: palette.textPrimary),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(width: 10),
            Column(
              children: [
                IconButton(
                  onPressed: onToggle,
                  style: IconButton.styleFrom(
                      backgroundColor: record?.isCompleted == true
                          ? palette.successSoft
                          : palette.primarySoft),
                  icon: Icon(
                    record?.isCompleted == true
                        ? Icons.check_rounded
                        : Icons.add_task_rounded,
                    color: record?.isCompleted == true
                        ? palette.success
                        : palette.primary,
                  ),
                ),
                const SizedBox(height: 8),
                IconButton(
                  onPressed: onNotes,
                  style: IconButton.styleFrom(
                      backgroundColor: palette.warningSoft),
                  icon: Icon(Icons.notes_rounded, color: palette.warning),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

int _ageMonths(DateTime birthDate) {
  final now = DateTime.now();
  final monthDelta =
      (now.year - birthDate.year) * 12 + now.month - birthDate.month;
  return monthDelta < 0 ? 0 : monthDelta;
}

AgeRange _rangeForAge(int ageMonths) {
  for (final range in developmentAgeRanges) {
    if (ageMonths >= range.minMonths && ageMonths <= range.maxMonths) {
      return range;
    }
  }
  return developmentAgeRanges.last;
}

String _categoryLabel(DevelopmentCategory category) {
  return switch (category) {
    DevelopmentCategory.motorGross => 'Motor grosier',
    DevelopmentCategory.motorFine => 'Motor fin',
    DevelopmentCategory.language => 'Limbaj',
    DevelopmentCategory.socialCognitive => 'Social & cognitiv',
  };
}

Color _categoryColor(DashboardPalette palette, DevelopmentCategory category) {
  return switch (category) {
    DevelopmentCategory.motorGross => palette.primary,
    DevelopmentCategory.motorFine => palette.warning,
    DevelopmentCategory.language => palette.success,
    DevelopmentCategory.socialCognitive => palette.tertiary,
  };
}
