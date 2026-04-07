import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/teething/domain/models/tooth_entry.dart';
import 'package:flutter/material.dart';

class TeethingPage extends StatelessWidget {
  const TeethingPage({super.key});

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
    final emerged = child == null
        ? const <ChildToothEntry>[]
        : controller
            .teethForChild(child.id)
            .where((item) => item.isEmerged)
            .toList(growable: false);
    final progress =
        primaryTeeth.isEmpty ? 0.0 : emerged.length / primaryTeeth.length;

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
                title: 'Dentitie',
                subtitle: child == null
                    ? 'Niciun copil selectat'
                    : 'Calendar de eruptie pentru ${child.name}',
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
                            progress: progress,
                            emerged: emerged.length,
                            total: primaryTeeth.length,
                            ageMonths: ageMonths,
                          ),
                          const SizedBox(height: 18),
                          _Section(
                            title: 'Timeline eruptie',
                            subtitle: 'Ordine, varste tipice si status curent',
                            child: Column(
                              children: [
                                for (var index = 0;
                                    index < primaryTeeth.length;
                                    index++)
                                  _ToothTile(
                                    tooth: primaryTeeth[index],
                                    record: child == null
                                        ? null
                                        : controller.toothRecordForChild(
                                            child.id,
                                            primaryTeeth[index].id,
                                          ),
                                    ageMonths: ageMonths,
                                    isLast: index == primaryTeeth.length - 1,
                                    onToggle: child == null
                                        ? null
                                        : () => controller.toggleTooth(
                                              childId: child.id,
                                              toothId: primaryTeeth[index].id,
                                            ),
                                    onEditDate: child == null
                                        ? null
                                        : () => _editDate(
                                              context,
                                              child.id,
                                              primaryTeeth[index].id,
                                              controller
                                                  .toothRecordForChild(
                                                    child.id,
                                                    primaryTeeth[index].id,
                                                  )
                                                  ?.emergedAt,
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

  Future<void> _editDate(
    BuildContext context,
    String childId,
    String toothId,
    DateTime? currentDate,
  ) async {
    final controller = AppScope.of(context);
    final picked = await showDatePicker(
      context: context,
      initialDate: currentDate ?? DateTime.now(),
      firstDate: DateTime.now().subtract(const Duration(days: 3650)),
      lastDate: DateTime.now(),
    );
    if (picked != null) {
      await controller.updateToothDate(
        childId: childId,
        toothId: toothId,
        emergedAt: picked,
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
                Text(
                  title,
                  style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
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

class _Hero extends StatelessWidget {
  const _Hero({
    required this.progress,
    required this.emerged,
    required this.total,
    required this.ageMonths,
  });

  final double progress;
  final int emerged;
  final int total;
  final int ageMonths;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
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
          Text(
            'Progres dentitie',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.4,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            '$emerged / $total dinti',
            style: TextStyle(
              fontSize: 32,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            '$ageMonths luni • ${(progress * 100).round()}% complet',
            style: TextStyle(
              fontWeight: FontWeight.w700,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 14),
          ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: LinearProgressIndicator(
              value: progress,
              minHeight: 10,
              backgroundColor: palette.backgroundGradient.first,
              color: palette.primary,
            ),
          ),
        ],
      ),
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
          Text(
            title,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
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

class _ToothTile extends StatelessWidget {
  const _ToothTile({
    required this.tooth,
    required this.record,
    required this.ageMonths,
    required this.isLast,
    required this.onToggle,
    required this.onEditDate,
  });

  final ToothDefinition tooth;
  final ChildToothEntry? record;
  final int ageMonths;
  final bool isLast;
  final VoidCallback? onToggle;
  final VoidCallback? onEditDate;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final status = record?.isEmerged == true
        ? 'Erupt'
        : ageMonths - tooth.typicalAgeMonths >= 2
            ? 'Intarziat'
            : ageMonths - tooth.typicalAgeMonths >= -2
                ? 'Curand'
                : 'In asteptare';
    final statusColor = record?.isEmerged == true
        ? palette.success
        : ageMonths - tooth.typicalAgeMonths >= 2
            ? palette.danger
            : ageMonths - tooth.typicalAgeMonths >= -2
                ? palette.warning
                : palette.textSecondary;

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
            Container(
              width: 48,
              height: 48,
              decoration: BoxDecoration(
                color: statusColor.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Icon(Icons.back_hand_rounded, color: statusColor),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          tooth.name,
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w900,
                            color: palette.textPrimary,
                          ),
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 10, vertical: 6),
                        decoration: BoxDecoration(
                          color: statusColor.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          status,
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w900,
                            color: statusColor,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '${tooth.typicalAgeMonths} luni • ${_typeLabel(tooth.type)} • ${_positionLabel(tooth.position, tooth.side)}',
                    style: TextStyle(
                      fontWeight: FontWeight.w600,
                      color: palette.textSecondary,
                    ),
                  ),
                  if (record?.emergedAt != null) ...[
                    const SizedBox(height: 6),
                    Text(
                      'Confirmat: ${_dateLabel(record!.emergedAt!)}',
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        color: palette.textPrimary,
                      ),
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
                    backgroundColor: record?.isEmerged == true
                        ? palette.successSoft
                        : palette.primarySoft,
                  ),
                  icon: Icon(
                    record?.isEmerged == true
                        ? Icons.check_rounded
                        : Icons.add_rounded,
                    color: record?.isEmerged == true
                        ? palette.success
                        : palette.primary,
                  ),
                ),
                if (record?.isEmerged == true) ...[
                  const SizedBox(height: 8),
                  IconButton(
                    onPressed: onEditDate,
                    style: IconButton.styleFrom(
                        backgroundColor: palette.warningSoft),
                    icon: Icon(Icons.edit_calendar_rounded,
                        color: palette.warning),
                  ),
                ],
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

String _typeLabel(ToothType type) {
  return switch (type) {
    ToothType.incisor => 'Incisiv',
    ToothType.canine => 'Canin',
    ToothType.molar => 'Molar',
  };
}

String _positionLabel(ToothPosition position, ToothSide side) {
  final pos = position == ToothPosition.upper ? 'sus' : 'jos';
  final sideLabel = switch (side) {
    ToothSide.left => 'stanga',
    ToothSide.right => 'dreapta',
    ToothSide.center => 'centru',
  };
  return '$sideLabel $pos';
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
