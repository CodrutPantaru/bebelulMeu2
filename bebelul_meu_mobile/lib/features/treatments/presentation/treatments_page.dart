import 'dart:async';

import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/children/domain/models/child.dart';
import 'package:bebelul_meu_mobile/features/treatments/domain/models/treatment.dart';
import 'package:flutter/material.dart';

class TreatmentsPage extends StatefulWidget {
  const TreatmentsPage({super.key});

  @override
  State<TreatmentsPage> createState() => _TreatmentsPageState();
}

class _TreatmentsPageState extends State<TreatmentsPage> {
  Timer? _ticker;

  @override
  void initState() {
    super.initState();
    _ticker = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) {
        setState(() {});
      }
    });
  }

  @override
  void dispose() {
    _ticker?.cancel();
    super.dispose();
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
    final treatments = activeChild == null
        ? const <Treatment>[]
        : controller.treatmentsForChild(activeChild.id);
    final groups = _buildGroups(treatments);
    final activeCount = treatments
        .where((item) => item.status == TreatmentStatus.active)
        .length;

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
              _TreatmentsHeader(
                title: 'Tratamente',
                subtitle: activeChild == null
                    ? 'Niciun copil selectat'
                    : 'Schema curenta pentru ${activeChild.name}',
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
                          _HeroCard(
                            childName: activeChild?.name,
                            activeCount: activeCount,
                          ),
                          const SizedBox(height: 20),
                          if (activeChild == null)
                            const _EmptyState(
                              title: 'Selecteaza un copil',
                              subtitle:
                                  'Alege copilul pentru care vrei sa gestionezi tratamentele.',
                              icon: Icons.child_care_rounded,
                            )
                          else if (treatments.isEmpty)
                            _EmptyState(
                              title: 'Nu exista tratamente active',
                              subtitle:
                                  'Adauga primul tratament pentru ${activeChild.name}.',
                              icon: Icons.medication_outlined,
                              actionLabel: 'Adauga tratament',
                              onAction: () => _openTreatmentEditor(context),
                            )
                          else
                            Column(
                              children: [
                                for (var index = 0;
                                    index < groups.length;
                                    index++) ...[
                                  _ConditionGroupCard(
                                    group: groups[index],
                                    onAddMedicine: () => _openTreatmentEditor(
                                      context,
                                      prefilledCondition:
                                          groups[index].condition,
                                    ),
                                    onMarkHealed: () =>
                                        _confirmGroupStatusUpdate(
                                      condition: groups[index].condition,
                                      nextStatus: TreatmentStatus.healed,
                                    ),
                                    onReactivate: () => _updateGroupStatus(
                                      groups[index].condition,
                                      TreatmentStatus.active,
                                    ),
                                    child: Column(
                                      children: [
                                        for (var treatmentIndex = 0;
                                            treatmentIndex <
                                                groups[index].treatments.length;
                                            treatmentIndex++)
                                          _TreatmentCard(
                                            treatment: groups[index]
                                                .treatments[treatmentIndex],
                                            doses: controller.dosesForTreatment(
                                              groups[index]
                                                  .treatments[treatmentIndex]
                                                  .id,
                                            ),
                                            nextDoseTime: controller
                                                .calculateNextDoseTime(
                                              groups[index]
                                                  .treatments[treatmentIndex],
                                            ),
                                            onRecordDose: () => _openDoseSheet(
                                              groups[index]
                                                  .treatments[treatmentIndex],
                                            ),
                                            onSetStatus: (status) =>
                                                controller.setTreatmentStatus(
                                              groups[index]
                                                  .treatments[treatmentIndex]
                                                  .id,
                                              status,
                                            ),
                                            onEdit: () => _openTreatmentEditor(
                                              context,
                                              treatment: groups[index]
                                                  .treatments[treatmentIndex],
                                            ),
                                            onDelete: () => _confirmDelete(
                                              groups[index]
                                                  .treatments[treatmentIndex],
                                            ),
                                          ),
                                      ],
                                    ),
                                  ),
                                  if (index != groups.length - 1)
                                    const SizedBox(height: 16),
                                ],
                              ],
                            ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              _BottomActionBar(
                label: 'Adauga tratament',
                onPressed: activeChild == null
                    ? null
                    : () => _openTreatmentEditor(context),
              ),
            ],
          ),
        ),
      ),
    );
  }

  List<_TreatmentGroup> _buildGroups(List<Treatment> treatments) {
    final grouped = <String, List<Treatment>>{};
    for (final treatment in treatments) {
      final key = (treatment.condition ?? '').trim().isEmpty
          ? 'General'
          : treatment.condition!.trim();
      grouped.putIfAbsent(key, () => <Treatment>[]).add(treatment);
    }

    final groups = grouped.entries.map((entry) {
      final items = [...entry.value]..sort((left, right) {
          if (left.status == TreatmentStatus.active &&
              right.status != TreatmentStatus.active) {
            return -1;
          }
          if (left.status != TreatmentStatus.active &&
              right.status == TreatmentStatus.active) {
            return 1;
          }
          return right.createdAt.compareTo(left.createdAt);
        });
      return _TreatmentGroup(
        condition: entry.key,
        treatments: items,
      );
    }).toList(growable: false);

    groups.sort((left, right) => left.condition.compareTo(right.condition));
    return groups;
  }

  Future<void> _openTreatmentEditor(
    BuildContext context, {
    Treatment? treatment,
    String? prefilledCondition,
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
      builder: (_) {
        return _TreatmentEditorSheet(
          child: child,
          initialTreatment: treatment,
          prefilledCondition: prefilledCondition,
          onSubmitted: ({
            required String medicineName,
            required String dosage,
            required TreatmentFrequency frequency,
            required DateTime startDate,
            String? condition,
            int? durationDays,
            String? notes,
            String? medicineUnit,
            int? customMinutes,
          }) async {
            if (treatment == null) {
              await controller.addTreatment(
                childId: child.id,
                medicineName: medicineName,
                dosage: dosage,
                frequency: frequency,
                startDate: startDate,
                condition: condition,
                durationDays: durationDays,
                notes: notes,
                medicineUnit: medicineUnit,
                customMinutes: customMinutes,
              );
              return;
            }

            await controller.updateTreatment(
              id: treatment.id,
              medicineName: medicineName,
              dosage: dosage,
              frequency: frequency,
              startDate: startDate,
              condition: condition,
              durationDays: durationDays,
              notes: notes,
              medicineUnit: medicineUnit,
              customMinutes: customMinutes,
            );
          },
        );
      },
    );
  }

  Future<void> _openDoseSheet(Treatment treatment) async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) {
        return _DoseEntrySheet(
          treatment: treatment,
          onSubmitted: ({
            required DateTime takenAt,
            required bool skipped,
            String? notes,
          }) async {
            await AppScope.of(context).addTreatmentDose(
              treatment: treatment,
              takenAt: takenAt,
              skipped: skipped,
              notes: notes,
            );
          },
        );
      },
    );
  }

  Future<void> _confirmDelete(Treatment treatment) async {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          backgroundColor: palette.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(22),
            side: BorderSide(color: palette.surfaceBorder),
          ),
          title: Text(
            'Stergi tratamentul?',
            style: TextStyle(
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          content: Text(
            'Se vor sterge si dozele inregistrate pentru ${treatment.medicineName}.',
            style: TextStyle(
              color: palette.textSecondary,
            ),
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
              style: FilledButton.styleFrom(backgroundColor: palette.danger),
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: const Text('Sterge'),
            ),
          ],
        );
      },
    );

    if (confirmed == true) {
      await controller.deleteTreatment(treatment.id);
    }
  }

  Future<void> _confirmGroupStatusUpdate({
    required String condition,
    required TreatmentStatus nextStatus,
  }) async {
    final palette = context.dashboardPalette;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          backgroundColor: palette.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(22),
            side: BorderSide(color: palette.surfaceBorder),
          ),
          title: Text(
            'Actualizezi starea conditiei?',
            style: TextStyle(
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          content: Text(
            nextStatus == TreatmentStatus.healed
                ? 'Toate tratamentele din "$condition" vor fi marcate ca vindecate.'
                : 'Toate tratamentele din "$condition" vor fi reactivate.',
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
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: const Text('Confirma'),
            ),
          ],
        );
      },
    );

    if (confirmed == true) {
      await _updateGroupStatus(condition, nextStatus);
    }
  }

  Future<void> _updateGroupStatus(
    String condition,
    TreatmentStatus status,
  ) async {
    final controller = AppScope.of(context);
    final child = controller.activeChild;
    if (child == null) {
      return;
    }

    final normalizedCondition = condition == 'General' ? null : condition;
    final treatments = controller
        .treatmentsForChild(child.id)
        .where((item) =>
            (item.condition ?? 'General') == (normalizedCondition ?? 'General'))
        .toList(growable: false);

    for (final treatment in treatments) {
      await controller.setTreatmentStatus(treatment.id, status);
    }
  }
}

class _TreatmentsHeader extends StatelessWidget {
  const _TreatmentsHeader({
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
      subtitle: 'Schimba rapid copilul activ pentru tratamente',
      child: Wrap(
        spacing: 10,
        runSpacing: 10,
        children: children.map((child) {
          final isSelected = child.id == activeChildId;
          final fill = isSelected ? palette.primarySoft : palette.surface;
          final border = isSelected ? palette.primary : palette.surfaceBorder;
          final foreground =
              isSelected ? palette.primary : palette.textSecondary;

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
                      color: foreground,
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

class _HeroCard extends StatelessWidget {
  const _HeroCard({
    required this.childName,
    required this.activeCount,
  });

  final String? childName;
  final int activeCount;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(28),
        gradient: LinearGradient(
          colors: [
            palette.primary,
            palette.secondary,
            palette.tertiary,
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.7),
            blurRadius: 20,
            offset: const Offset(0, 12),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  childName == null
                      ? 'Niciun copil selectat'
                      : 'Tratamente pentru $childName',
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w900,
                    color: Colors.white,
                  ),
                ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(
                    color: Colors.white.withValues(alpha: 0.24),
                  ),
                ),
                child: Text(
                  activeCount == 1 ? '1 activ' : '$activeCount active',
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w900,
                    color: Colors.white,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            'Countdown live pentru doze, status per tratament si acces rapid la istoricul administrarii.',
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: Colors.white.withValues(alpha: 0.92),
            ),
          ),
        ],
      ),
    );
  }
}

class _ConditionGroupCard extends StatelessWidget {
  const _ConditionGroupCard({
    required this.group,
    required this.onAddMedicine,
    required this.onMarkHealed,
    required this.onReactivate,
    required this.child,
  });

  final _TreatmentGroup group;
  final VoidCallback onAddMedicine;
  final VoidCallback onMarkHealed;
  final VoidCallback onReactivate;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(26),
        border: Border.all(color: palette.surfaceBorder),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.55),
            blurRadius: 16,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(18, 18, 18, 16),
            decoration: BoxDecoration(
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(25),
              ),
              gradient: LinearGradient(
                colors: [
                  palette.secondary,
                  palette.tertiary,
                ],
              ),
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
                            group.condition,
                            style: const TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.w900,
                              color: Colors.white,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            group.treatments.length == 1
                                ? '1 tratament'
                                : '${group.treatments.length} tratamente',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: Colors.white.withValues(alpha: 0.9),
                            ),
                          ),
                        ],
                      ),
                    ),
                    if (group.isHealed)
                      _HeaderActionButton(
                        label: 'Reactiveaza',
                        onPressed: onReactivate,
                      )
                    else
                      _HeaderActionButton(
                        label: 'Adauga',
                        onPressed: onAddMedicine,
                      ),
                  ],
                ),
                if (!group.isHealed) ...[
                  const SizedBox(height: 10),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: TextButton.icon(
                      onPressed: onMarkHealed,
                      style: TextButton.styleFrom(
                        foregroundColor: Colors.white,
                        padding: EdgeInsets.zero,
                      ),
                      icon: const Icon(Icons.check_circle_rounded, size: 18),
                      label: const Text(
                        'Marcheaza vindecata',
                        style: TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 14, 14, 14),
            child: child,
          ),
        ],
      ),
    );
  }
}

class _HeaderActionButton extends StatelessWidget {
  const _HeaderActionButton({
    required this.label,
    required this.onPressed,
  });

  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return FilledButton(
      onPressed: onPressed,
      style: FilledButton.styleFrom(
        backgroundColor: Colors.white,
        foregroundColor: context.dashboardPalette.secondary,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
        ),
      ),
      child: Text(
        label,
        style: const TextStyle(fontWeight: FontWeight.w900),
      ),
    );
  }
}

class _TreatmentCard extends StatelessWidget {
  const _TreatmentCard({
    required this.treatment,
    required this.doses,
    required this.nextDoseTime,
    required this.onRecordDose,
    required this.onSetStatus,
    required this.onEdit,
    required this.onDelete,
  });

  final Treatment treatment;
  final List<TreatmentDose> doses;
  final DateTime? nextDoseTime;
  final VoidCallback onRecordDose;
  final ValueChanged<TreatmentStatus> onSetStatus;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final lastDose = doses.isEmpty ? null : doses.first;
    final daysRemaining = _daysRemaining(treatment);
    final isDue =
        nextDoseTime != null && !nextDoseTime!.isAfter(DateTime.now());

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: palette.backgroundGradient.first,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: palette.surfaceBorder),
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
                      treatment.medicineName,
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${treatment.dosage} • ${_frequencyLabel(treatment.frequency)}',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              _StatusPill(status: treatment.status),
            ],
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              _InfoBadge(
                title: 'Urmatoarea doza',
                value: _formatTimeUntil(nextDoseTime),
                accent: isDue ? palette.danger : palette.primary,
                softAccent: isDue ? palette.dangerSoft : palette.primarySoft,
              ),
              _InfoBadge(
                title: 'Ultima doza',
                value: lastDose == null
                    ? 'Nicio doza'
                    : _formatDateTime(DateTime.parse(lastDose.takenAt)),
                accent: palette.secondary,
                softAccent: palette.secondarySoft,
              ),
              _InfoBadge(
                title: 'Durata',
                value: treatment.durationDays == null
                    ? 'Nespecificata'
                    : '${treatment.durationDays} zile',
                caption: daysRemaining == null ? null : '$daysRemaining ramase',
                accent: palette.tertiary,
                softAccent: palette.tertiarySoft,
              ),
              _InfoBadge(
                title: 'Istoric doze',
                value: doses.length == 1 ? '1 doza' : '${doses.length} doze',
                accent: palette.warning,
                softAccent: palette.warningSoft,
              ),
            ],
          ),
          if ((treatment.notes ?? '').isNotEmpty) ...[
            const SizedBox(height: 14),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: palette.surface,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: palette.surfaceBorder),
              ),
              child: Text(
                treatment.notes!,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: palette.textSecondary,
                ),
              ),
            ),
          ],
          if (doses.isNotEmpty) ...[
            const SizedBox(height: 14),
            Text(
              'Istoric recent',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w900,
                color: palette.textPrimary,
              ),
            ),
            const SizedBox(height: 8),
            for (final dose in doses.take(3)) _DoseHistoryRow(dose: dose),
          ],
          const SizedBox(height: 14),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              if (treatment.status == TreatmentStatus.active)
                _ActionButton(
                  label: 'Doza',
                  icon: Icons.add_task_rounded,
                  foreground: palette.surface,
                  background: palette.success,
                  onPressed: onRecordDose,
                ),
              if (treatment.status == TreatmentStatus.active)
                _ActionButton(
                  label: 'Completeaza',
                  icon: Icons.done_all_rounded,
                  foreground: palette.surface,
                  background: palette.primary,
                  onPressed: () => onSetStatus(TreatmentStatus.completed),
                ),
              if (treatment.status == TreatmentStatus.active)
                _ActionButton(
                  label: 'Pauza',
                  icon: Icons.pause_rounded,
                  foreground: palette.surface,
                  background: palette.warning,
                  onPressed: () => onSetStatus(TreatmentStatus.paused),
                ),
              if (treatment.status == TreatmentStatus.paused)
                _ActionButton(
                  label: 'Reia',
                  icon: Icons.play_arrow_rounded,
                  foreground: palette.surface,
                  background: palette.success,
                  onPressed: () => onSetStatus(TreatmentStatus.active),
                ),
              _ActionButton(
                label: 'Editeaza',
                icon: Icons.edit_rounded,
                foreground: palette.textPrimary,
                background: palette.surface,
                borderColor: palette.surfaceBorder,
                onPressed: onEdit,
              ),
              _ActionButton(
                label: 'Sterge',
                icon: Icons.delete_outline_rounded,
                foreground: palette.surface,
                background: palette.danger,
                onPressed: onDelete,
              ),
            ],
          ),
        ],
      ),
    );
  }

  int? _daysRemaining(Treatment treatment) {
    if (treatment.durationDays == null) {
      return null;
    }

    final startDate = DateTime.tryParse(treatment.startDate);
    if (startDate == null) {
      return null;
    }

    final endDate = startDate.add(Duration(days: treatment.durationDays!));
    final remaining = endDate.difference(DateTime.now()).inHours / 24;
    return remaining <= 0 ? 0 : remaining.ceil();
  }

  String _frequencyLabel(TreatmentFrequency frequency) {
    return switch (frequency) {
      TreatmentFrequency.once => 'O data',
      TreatmentFrequency.daily => 'Zilnic',
      TreatmentFrequency.twiceDaily => 'De 2 ori / zi',
      TreatmentFrequency.threeTimesDaily => 'De 3 ori / zi',
      TreatmentFrequency.fourTimesDaily => 'De 4 ori / zi',
      TreatmentFrequency.every6h => 'La 6h',
      TreatmentFrequency.every8h => 'La 8h',
      TreatmentFrequency.every12h => 'La 12h',
      TreatmentFrequency.weekly => 'Saptamanal',
      TreatmentFrequency.custom => 'Interval custom',
      TreatmentFrequency.asNeeded => 'La nevoie',
    };
  }

  String _formatTimeUntil(DateTime? nextDoseTime) {
    if (nextDoseTime == null) {
      return 'Neschedata';
    }

    final diff = nextDoseTime.difference(DateTime.now());
    if (diff.inSeconds <= 0) {
      return 'Acum!';
    }
    final hours = diff.inHours;
    final minutes = diff.inMinutes % 60;
    final seconds = diff.inSeconds % 60;
    if (hours > 0) {
      return '${hours}h ${minutes}m';
    }
    if (minutes > 0) {
      return '${minutes}m ${seconds}s';
    }
    return '${seconds}s';
  }

  String _formatDateTime(DateTime value) {
    return '${value.day.toString().padLeft(2, '0')} ${_monthShort(value.month)} ${value.hour.toString().padLeft(2, '0')}:${value.minute.toString().padLeft(2, '0')}';
  }

  String _monthShort(int month) {
    return switch (month) {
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
  }
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({
    required this.status,
  });

  final TreatmentStatus status;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final (background, foreground, border, label) = switch (status) {
      TreatmentStatus.active => (
          palette.successSoft,
          palette.success,
          palette.successBorder,
          'Activ',
        ),
      TreatmentStatus.completed => (
          palette.primarySoft,
          palette.primary,
          palette.primary,
          'Completat',
        ),
      TreatmentStatus.paused => (
          palette.warningSoft,
          palette.warning,
          palette.warningBorder,
          'Pauza',
        ),
      TreatmentStatus.cancelled => (
          palette.dangerSoft,
          palette.danger,
          palette.danger,
          'Anulat',
        ),
      TreatmentStatus.healed => (
          palette.tertiarySoft,
          palette.tertiary,
          palette.tertiary,
          'Vindecat',
        ),
    };

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: border),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w900,
          color: foreground,
        ),
      ),
    );
  }
}

class _InfoBadge extends StatelessWidget {
  const _InfoBadge({
    required this.title,
    required this.value,
    this.caption,
    required this.accent,
    required this.softAccent,
  });

  final String title;
  final String value;
  final String? caption;
  final Color accent;
  final Color softAccent;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      constraints: const BoxConstraints(minWidth: 156),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: softAccent,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title.toUpperCase(),
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.7,
              color: accent,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            value,
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          if (caption != null) ...[
            const SizedBox(height: 4),
            Text(
              caption!,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: palette.textSecondary,
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _DoseHistoryRow extends StatelessWidget {
  const _DoseHistoryRow({
    required this.dose,
  });

  final TreatmentDose dose;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final timestamp = DateTime.parse(dose.takenAt);

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Container(
            width: 10,
            height: 10,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: dose.skipped ? palette.warning : palette.success,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              dose.skipped
                  ? 'Doza sarita • ${_dateLabel(timestamp)}'
                  : '${dose.dosage} • ${_dateLabel(timestamp)}',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: palette.textSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }

  String _dateLabel(DateTime date) {
    return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')} ${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')}';
  }
}

class _ActionButton extends StatelessWidget {
  const _ActionButton({
    required this.label,
    required this.icon,
    required this.foreground,
    required this.background,
    this.borderColor,
    required this.onPressed,
  });

  final String label;
  final IconData icon;
  final Color foreground;
  final Color background;
  final Color? borderColor;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return FilledButton.icon(
      onPressed: onPressed,
      style: FilledButton.styleFrom(
        backgroundColor: background,
        foregroundColor: foreground,
        side: borderColor == null ? null : BorderSide(color: borderColor!),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
        ),
      ),
      icon: Icon(icon, size: 18),
      label: Text(
        label,
        style: const TextStyle(fontWeight: FontWeight.w900),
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
            color: palette.surfaceShadow.withValues(alpha: 0.5),
            blurRadius: 14,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: TextStyle(
              fontSize: 17,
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
          const SizedBox(height: 14),
          child,
        ],
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({
    required this.title,
    required this.subtitle,
    required this.icon,
    this.actionLabel,
    this.onAction,
  });

  final String title;
  final String subtitle;
  final IconData icon;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return _SectionCard(
      title: title,
      subtitle: subtitle,
      child: Center(
        child: Column(
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: palette.secondarySoft,
                borderRadius: BorderRadius.circular(22),
              ),
              child: Icon(
                icon,
                size: 34,
                color: palette.secondary,
              ),
            ),
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: 18),
              FilledButton.icon(
                onPressed: onAction,
                style: FilledButton.styleFrom(
                  backgroundColor: palette.primary,
                  foregroundColor: palette.surface,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
                ),
                icon: const Icon(Icons.add_rounded),
                label: Text(
                  actionLabel!,
                  style: const TextStyle(fontWeight: FontWeight.w900),
                ),
              ),
            ],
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

class _TreatmentEditorSheet extends StatefulWidget {
  const _TreatmentEditorSheet({
    required this.child,
    this.initialTreatment,
    this.prefilledCondition,
    required this.onSubmitted,
  });

  final Child child;
  final Treatment? initialTreatment;
  final String? prefilledCondition;
  final Future<void> Function({
    required String medicineName,
    required String dosage,
    required TreatmentFrequency frequency,
    required DateTime startDate,
    String? condition,
    int? durationDays,
    String? notes,
    String? medicineUnit,
    int? customMinutes,
  }) onSubmitted;

  @override
  State<_TreatmentEditorSheet> createState() => _TreatmentEditorSheetState();
}

class _TreatmentEditorSheetState extends State<_TreatmentEditorSheet> {
  final TextEditingController _conditionController = TextEditingController();
  final TextEditingController _medicineController = TextEditingController();
  final TextEditingController _dosageController = TextEditingController();
  final TextEditingController _unitController = TextEditingController();
  final TextEditingController _durationController = TextEditingController();
  final TextEditingController _notesController = TextEditingController();
  final TextEditingController _customMinutesController =
      TextEditingController();

  late TreatmentFrequency _frequency;
  late DateTime _startDateTime;
  String? _errorText;
  bool _saving = false;

  bool get _isEditing => widget.initialTreatment != null;

  @override
  void initState() {
    super.initState();
    final treatment = widget.initialTreatment;
    _conditionController.text =
        treatment?.condition ?? widget.prefilledCondition ?? '';
    _medicineController.text = treatment?.medicineName ?? '';
    _dosageController.text = treatment?.dosage ?? '';
    _unitController.text = treatment?.medicineUnit ?? '';
    _durationController.text =
        treatment?.durationDays == null ? '' : '${treatment!.durationDays}';
    _notesController.text = treatment?.notes ?? '';
    _customMinutesController.text =
        treatment?.customMinutes == null ? '30' : '${treatment!.customMinutes}';
    _frequency = treatment?.frequency ?? TreatmentFrequency.daily;
    _startDateTime =
        DateTime.tryParse(treatment?.startDate ?? '') ?? DateTime.now();
  }

  @override
  void dispose() {
    _conditionController.dispose();
    _medicineController.dispose();
    _dosageController.dispose();
    _unitController.dispose();
    _durationController.dispose();
    _notesController.dispose();
    _customMinutesController.dispose();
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
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _SheetHeader(
                  title: _isEditing ? 'Editeaza tratamentul' : 'Tratament nou',
                  subtitle: 'Copil selectat: ${widget.child.name}',
                ),
                const SizedBox(height: 16),
                const _SheetLabel(label: 'Conditie'),
                const SizedBox(height: 8),
                TextField(
                  controller: _conditionController,
                  decoration: _inputDecoration(
                    context,
                    hintText: 'Ex: Febra, Tuse, General',
                  ),
                ),
                const SizedBox(height: 14),
                const _SheetLabel(label: 'Medicament'),
                const SizedBox(height: 8),
                TextField(
                  controller: _medicineController,
                  decoration: _inputDecoration(
                    context,
                    hintText: 'Ex: Ibuprofen',
                    errorText: _errorText,
                  ),
                ),
                const SizedBox(height: 14),
                const _SheetLabel(label: 'Doza'),
                const SizedBox(height: 8),
                TextField(
                  controller: _dosageController,
                  decoration: _inputDecoration(
                    context,
                    hintText: 'Ex: 5 ml / 1 doza',
                  ),
                ),
                const SizedBox(height: 14),
                const _SheetLabel(label: 'Unitate'),
                const SizedBox(height: 8),
                TextField(
                  controller: _unitController,
                  decoration: _inputDecoration(
                    context,
                    hintText: 'Optional, ex: ml',
                  ),
                ),
                const SizedBox(height: 14),
                const _SheetLabel(label: 'Frecventa'),
                const SizedBox(height: 8),
                DropdownButtonFormField<TreatmentFrequency>(
                  initialValue: _frequency,
                  decoration: _inputDecoration(
                    context,
                    hintText: 'Alege frecventa',
                  ),
                  items: TreatmentFrequency.values.map((frequency) {
                    return DropdownMenuItem(
                      value: frequency,
                      child: Text(_frequencyLabel(frequency)),
                    );
                  }).toList(growable: false),
                  onChanged: (value) {
                    if (value != null) {
                      setState(() => _frequency = value);
                    }
                  },
                ),
                if (_frequency == TreatmentFrequency.custom) ...[
                  const SizedBox(height: 14),
                  const _SheetLabel(label: 'Interval custom (minute)'),
                  const SizedBox(height: 8),
                  TextField(
                    controller: _customMinutesController,
                    keyboardType: TextInputType.number,
                    decoration: _inputDecoration(
                      context,
                      hintText: 'Ex: 45',
                    ),
                  ),
                ],
                const SizedBox(height: 14),
                const _SheetLabel(label: 'Start'),
                const SizedBox(height: 8),
                InkWell(
                  borderRadius: BorderRadius.circular(16),
                  onTap: _saving ? null : _pickStartDateTime,
                  child: Ink(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 14,
                    ),
                    decoration: BoxDecoration(
                      color: palette.backgroundGradient.first,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: palette.surfaceBorder),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          Icons.calendar_month_rounded,
                          color: palette.primary,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            _formatDateTime(_startDateTime),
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
                const SizedBox(height: 14),
                const _SheetLabel(label: 'Durata (zile)'),
                const SizedBox(height: 8),
                TextField(
                  controller: _durationController,
                  keyboardType: TextInputType.number,
                  decoration: _inputDecoration(
                    context,
                    hintText: 'Optional, ex: 7',
                  ),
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
                _SheetSubmitButton(
                  label: _isEditing ? 'Actualizeaza' : 'Salveaza tratamentul',
                  saving: _saving,
                  onPressed: _submit,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _pickStartDateTime() async {
    final date = await showDatePicker(
      context: context,
      initialDate: _startDateTime,
      firstDate: widget.child.birthDate,
      lastDate: DateTime.now().add(const Duration(days: 365)),
    );
    if (date == null || !mounted) {
      return;
    }

    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(_startDateTime),
    );
    if (time == null) {
      return;
    }

    setState(() {
      _startDateTime = DateTime(
        date.year,
        date.month,
        date.day,
        time.hour,
        time.minute,
      );
    });
  }

  Future<void> _submit() async {
    final medicineName = _medicineController.text.trim();
    final dosage = _dosageController.text.trim();
    final durationValue = _durationController.text.trim();
    final durationDays =
        durationValue.isEmpty ? null : int.tryParse(durationValue);
    final customValue = _customMinutesController.text.trim();
    final customMinutes = _frequency == TreatmentFrequency.custom
        ? int.tryParse(customValue)
        : null;

    if (medicineName.isEmpty || dosage.isEmpty) {
      setState(() => _errorText = 'Completeaza medicamentul si doza.');
      return;
    }
    if (durationValue.isNotEmpty &&
        (durationDays == null || durationDays <= 0)) {
      setState(() => _errorText = 'Durata trebuie sa fie un numar pozitiv.');
      return;
    }
    if (_frequency == TreatmentFrequency.custom &&
        (customMinutes == null || customMinutes <= 0)) {
      setState(() => _errorText = 'Intervalul custom trebuie sa fie valid.');
      return;
    }

    setState(() {
      _saving = true;
      _errorText = null;
    });

    await widget.onSubmitted(
      medicineName: medicineName,
      dosage: dosage,
      frequency: _frequency,
      startDate: _startDateTime,
      condition: _conditionController.text,
      durationDays: durationDays,
      notes: _notesController.text,
      medicineUnit: _unitController.text,
      customMinutes: customMinutes,
    );

    if (mounted) {
      Navigator.of(context).pop();
    }
  }

  String _frequencyLabel(TreatmentFrequency frequency) {
    return switch (frequency) {
      TreatmentFrequency.once => 'O data',
      TreatmentFrequency.daily => 'Zilnic',
      TreatmentFrequency.twiceDaily => 'De 2 ori / zi',
      TreatmentFrequency.threeTimesDaily => 'De 3 ori / zi',
      TreatmentFrequency.fourTimesDaily => 'De 4 ori / zi',
      TreatmentFrequency.every6h => 'La 6 ore',
      TreatmentFrequency.every8h => 'La 8 ore',
      TreatmentFrequency.every12h => 'La 12 ore',
      TreatmentFrequency.weekly => 'Saptamanal',
      TreatmentFrequency.custom => 'Custom',
      TreatmentFrequency.asNeeded => 'La nevoie',
    };
  }

  String _formatDateTime(DateTime value) {
    return '${value.day} ${_monthLong(value.month)} ${value.year}, ${value.hour.toString().padLeft(2, '0')}:${value.minute.toString().padLeft(2, '0')}';
  }

  String _monthLong(int month) {
    return switch (month) {
      1 => 'ianuarie',
      2 => 'februarie',
      3 => 'martie',
      4 => 'aprilie',
      5 => 'mai',
      6 => 'iunie',
      7 => 'iulie',
      8 => 'august',
      9 => 'septembrie',
      10 => 'octombrie',
      11 => 'noiembrie',
      _ => 'decembrie',
    };
  }
}

class _DoseEntrySheet extends StatefulWidget {
  const _DoseEntrySheet({
    required this.treatment,
    required this.onSubmitted,
  });

  final Treatment treatment;
  final Future<void> Function({
    required DateTime takenAt,
    required bool skipped,
    String? notes,
  }) onSubmitted;

  @override
  State<_DoseEntrySheet> createState() => _DoseEntrySheetState();
}

class _DoseEntrySheetState extends State<_DoseEntrySheet> {
  final TextEditingController _notesController = TextEditingController();
  late DateTime _takenAt;
  bool _skipped = false;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _takenAt = DateTime.now();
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
              _SheetHeader(
                title: 'Inregistreaza doza',
                subtitle: widget.treatment.medicineName,
              ),
              const SizedBox(height: 16),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: palette.tertiarySoft,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: palette.tertiary),
                ),
                child: Text(
                  widget.treatment.dosage,
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
              ),
              const SizedBox(height: 14),
              const _SheetLabel(label: 'Data si ora'),
              const SizedBox(height: 8),
              InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: _saving ? null : _pickTakenAt,
                child: Ink(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 14,
                  ),
                  decoration: BoxDecoration(
                    color: palette.backgroundGradient.first,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: palette.surfaceBorder),
                  ),
                  child: Row(
                    children: [
                      Icon(Icons.access_time_rounded, color: palette.primary),
                      const SizedBox(width: 10),
                      Text(
                        _formatDateTime(_takenAt),
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: palette.textPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 14),
              SwitchListTile.adaptive(
                contentPadding: EdgeInsets.zero,
                value: _skipped,
                activeThumbColor: palette.warning,
                title: Text(
                  'Marcheaza ca sarita',
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    color: palette.textPrimary,
                  ),
                ),
                subtitle: Text(
                  'Pastreaza evenimentul fara administrare efectiva.',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: palette.textSecondary,
                  ),
                ),
                onChanged: (value) => setState(() => _skipped = value),
              ),
              const SizedBox(height: 8),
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
              _SheetSubmitButton(
                label: 'Salveaza doza',
                saving: _saving,
                onPressed: _submit,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _pickTakenAt() async {
    final date = await showDatePicker(
      context: context,
      initialDate: _takenAt,
      firstDate: DateTime.now().subtract(const Duration(days: 365)),
      lastDate: DateTime.now().add(const Duration(days: 365)),
    );
    if (date == null || !mounted) {
      return;
    }

    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(_takenAt),
    );
    if (time == null) {
      return;
    }

    setState(() {
      _takenAt = DateTime(
        date.year,
        date.month,
        date.day,
        time.hour,
        time.minute,
      );
    });
  }

  Future<void> _submit() async {
    setState(() => _saving = true);
    await widget.onSubmitted(
      takenAt: _takenAt,
      skipped: _skipped,
      notes: _notesController.text,
    );
    if (mounted) {
      Navigator.of(context).pop();
    }
  }

  String _formatDateTime(DateTime value) {
    return '${value.day}/${value.month}/${value.year} ${value.hour.toString().padLeft(2, '0')}:${value.minute.toString().padLeft(2, '0')}';
  }
}

class _SheetHeader extends StatelessWidget {
  const _SheetHeader({
    required this.title,
    required this.subtitle,
  });

  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: TextStyle(
                  fontSize: 20,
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
            ],
          ),
        ),
        IconButton(
          onPressed: () => Navigator.of(context).pop(),
          icon: Icon(Icons.close_rounded, color: palette.textSecondary),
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

class _SheetSubmitButton extends StatelessWidget {
  const _SheetSubmitButton({
    required this.label,
    required this.saving,
    required this.onPressed,
  });

  final String label;
  final bool saving;
  final Future<void> Function() onPressed;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return SizedBox(
      width: double.infinity,
      child: FilledButton(
        onPressed: saving ? null : onPressed,
        style: FilledButton.styleFrom(
          backgroundColor: palette.primary,
          foregroundColor: palette.surface,
          padding: const EdgeInsets.symmetric(vertical: 15),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
        ),
        child: saving
            ? SizedBox(
                width: 20,
                height: 20,
                child: CircularProgressIndicator(
                  strokeWidth: 2,
                  color: palette.surface,
                ),
              )
            : Text(
                label,
                style: const TextStyle(fontWeight: FontWeight.w900),
              ),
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

class _TreatmentGroup {
  const _TreatmentGroup({
    required this.condition,
    required this.treatments,
  });

  final String condition;
  final List<Treatment> treatments;

  bool get isHealed =>
      treatments.isNotEmpty &&
      treatments.every((item) => item.status == TreatmentStatus.healed);
}
