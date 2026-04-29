import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/children/domain/models/child.dart'
    as child_model;
import 'package:bebelul_meu_mobile/features/children/presentation/manage_children_page.dart';
import 'package:bebelul_meu_mobile/features/config/presentation/config_page.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_cards.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:bebelul_meu_mobile/features/measurements/domain/models/measurement.dart';
import 'package:bebelul_meu_mobile/features/vaccines/domain/models/vaccine_entry.dart';
import 'package:flutter/material.dart';

class VaccinesPage extends StatefulWidget {
  const VaccinesPage({super.key});

  @override
  State<VaccinesPage> createState() => _VaccinesPageState();
}

class _VaccinesPageState extends State<VaccinesPage> {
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
    final vaccines = child == null
        ? const <VaccineEntry>[]
        : controller.vaccinesForChild(child.id);
    final filtered = vaccines;
    final stats = _buildStats(vaccines);
    final nextVaccine = _nextVaccine(vaccines);
    final latestWeight = child == null
        ? null
        : controller.latestMeasurementForChild(
            child.id,
            type: MeasurementType.weight,
          );
    final latestHeight = child == null
        ? null
        : controller.latestMeasurementForChild(
            child.id,
            type: MeasurementType.height,
          );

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
                onBack: () => Navigator.of(context).maybePop(),
                onProfileTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => const ConfigPage(),
                    ),
                  );
                },
              ),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(18, 16, 18, 112),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 520),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Vaccinări',
                            style: TextStyle(
                              fontSize: 32,
                              height: 1,
                              fontWeight: FontWeight.w900,
                              letterSpacing: -0.8,
                              color: palette.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Calendar și evidență vaccinuri',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w700,
                              color: palette.textSecondary,
                            ),
                          ),
                          const SizedBox(height: 18),
                          _ChildProfileCard(
                            child: child,
                            weightKg: latestWeight == null
                                ? null
                                : latestWeight.value / 1000,
                            heightCm: latestHeight?.value,
                            onProfileTap: () {
                              Navigator.of(context).push(
                                MaterialPageRoute<void>(
                                  builder: (_) => const ManageChildrenPage(),
                                ),
                              );
                            },
                          ),
                          const SizedBox(height: 16),
                          _Hero(
                            nextVaccine: nextVaccine,
                            onDetails: nextVaccine == null
                                ? null
                                : () => _openDoneSheet(nextVaccine),
                          ),
                          const SizedBox(height: 16),
                          Row(
                            children: [
                              Expanded(
                                child: _StatCard(
                                  title: 'Făcute',
                                  value: '${stats.completed}',
                                  icon: Icons.check_circle_outline_rounded,
                                  accent: palette.success,
                                  soft: palette.successSoft,
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: _StatCard(
                                  title: 'Următoare',
                                  value: '${stats.remaining}',
                                  icon: Icons.schedule_rounded,
                                  accent: palette.secondary,
                                  soft: palette.secondarySoft,
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: _StatCard(
                                  title: 'Schema',
                                  value: '0-12 luni',
                                  icon: Icons.calendar_month_rounded,
                                  accent: palette.primary,
                                  soft: palette.primarySoft,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 22),
                          _Section(
                            title: 'Calendar vaccinuri',
                            subtitle: filtered.isEmpty
                                ? 'Nu există vaccinuri pentru copilul selectat'
                                : null,
                            trailing: child == null
                                ? null
                                : TextButton.icon(
                                    onPressed: () => _openEditor(context),
                                    icon: const Icon(Icons.add_rounded),
                                    label: const Text('Optional'),
                                  ),
                            child: filtered.isEmpty
                                ? const _EmptyState()
                                : Column(
                                    children: [
                                      for (var index = 0;
                                          index < filtered.length;
                                          index++)
                                        _VaccineTile(
                                          item: filtered[index],
                                          isLast: index == filtered.length - 1,
                                          onToggleDone: () =>
                                              _openDoneSheet(filtered[index]),
                                          onEdit: filtered[index].isOptional
                                              ? () => _openEditor(
                                                    context,
                                                    entry: filtered[index],
                                                  )
                                              : null,
                                          onDelete: filtered[index].isOptional
                                              ? () => _confirmDelete(
                                                  filtered[index])
                                              : null,
                                        ),
                                    ],
                                  ),
                          ),
                          const SizedBox(height: 18),
                          const _NoteCard(),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              _BottomBar(
                onPressed: child == null ? null : () => _openEditor(context),
              ),
            ],
          ),
        ),
      ),
    );
  }

  _VaccineStats _buildStats(List<VaccineEntry> items) {
    var completed = 0;
    for (final item in items) {
      if (item.isDone) completed += 1;
    }
    return _VaccineStats(
      completed: completed,
      remaining: items.length - completed,
    );
  }

  VaccineEntry? _nextVaccine(List<VaccineEntry> items) {
    final pending = items.where((item) => !item.isDone).toList(growable: false);
    if (pending.isEmpty) {
      return null;
    }

    pending.sort((left, right) => left.dueDate.compareTo(right.dueDate));
    return pending.first;
  }

  Future<void> _openDoneSheet(VaccineEntry item) async {
    final controller = AppScope.of(context);
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (_) => _DoneSheet(
        item: item,
        onSave: (date) =>
            controller.setVaccineCompleted(id: item.id, completedAt: date),
        onPending:
            item.isDone ? () => controller.markVaccinePending(item.id) : null,
      ),
    );
  }

  Future<void> _openEditor(BuildContext context, {VaccineEntry? entry}) async {
    final controller = AppScope.of(context);
    final child = controller.activeChild;
    if (child == null) return;
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _EditorSheet(
        entry: entry,
        onSave: ({
          required String name,
          required int ageInMonths,
          required String diseases,
          required VaccineAdministration administration,
          required VaccineLocation location,
          required int painLevel,
          required DateTime dueDate,
          required List<String> sideEffects,
          String? notes,
        }) {
          if (entry == null) {
            return controller.addOptionalVaccine(
              childId: child.id,
              name: name,
              ageInMonths: ageInMonths,
              diseases: diseases,
              administration: administration,
              location: location,
              painLevel: painLevel,
              dueDate: dueDate,
              sideEffects: sideEffects,
              notes: notes,
            );
          }
          return controller.updateVaccine(
            id: entry.id,
            name: name,
            ageInMonths: ageInMonths,
            diseases: diseases,
            administration: administration,
            location: location,
            painLevel: painLevel,
            dueDate: dueDate,
            sideEffects: sideEffects,
            notes: notes,
          );
        },
      ),
    );
  }

  Future<void> _confirmDelete(VaccineEntry item) async {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        backgroundColor: palette.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: BorderSide(color: palette.surfaceBorder),
        ),
        title: Text(
          'Stergi vaccinul optional?',
          style: TextStyle(
              fontWeight: FontWeight.w900, color: palette.textPrimary),
        ),
        content:
            Text(item.name, style: TextStyle(color: palette.textSecondary)),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child:
                Text('Renunta', style: TextStyle(color: palette.textSecondary)),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            style: FilledButton.styleFrom(backgroundColor: palette.danger),
            child: const Text('Sterge'),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      await controller.deleteVaccine(item.id);
    }
  }
}

class _VaccineStats {
  const _VaccineStats({
    required this.completed,
    required this.remaining,
  });

  final int completed;
  final int remaining;
}

class _Header extends StatelessWidget {
  const _Header({
    required this.onBack,
    required this.onProfileTap,
  });

  final VoidCallback onBack;
  final VoidCallback onProfileTap;

  @override
  Widget build(BuildContext context) {
    return DashboardHeader(
      onBack: onBack,
      onProfileTap: onProfileTap,
    );
  }
}

class _Hero extends StatelessWidget {
  const _Hero({
    required this.nextVaccine,
    this.onDetails,
  });

  final VaccineEntry? nextVaccine;
  final VoidCallback? onDetails;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final item = nextVaccine;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.centerLeft,
          end: Alignment.centerRight,
          colors: [palette.warningSoft, palette.surface],
        ),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: palette.warningBorder),
        boxShadow: [
          BoxShadow(
            color: palette.warning.withValues(alpha: 0.10),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 62,
            height: 62,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: palette.warningSoft,
              border: Border.all(color: palette.warningBorder),
            ),
            child: Icon(
              item?.administration == VaccineAdministration.oral
                  ? Icons.medication_liquid_rounded
                  : Icons.vaccines_rounded,
              color: palette.warning,
              size: 31,
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item == null ? 'Schema completă' : 'Următorul vaccin',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w900,
                    color: palette.warning,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  item?.name ?? 'Nu există vaccinuri restante',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 22,
                    height: 1.1,
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  item == null
                      ? 'Toate vaccinurile sunt marcate ca efectuate.'
                      : 'Programat: ${_dateLabel(item.dueDate)}',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: palette.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          OutlinedButton(
            onPressed: onDetails,
            style: OutlinedButton.styleFrom(
              foregroundColor: palette.warning,
              side: BorderSide(color: palette.warningBorder),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            ),
            child: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Vezi',
                  style: TextStyle(fontWeight: FontWeight.w900),
                ),
                SizedBox(width: 4),
                Icon(Icons.chevron_right_rounded, size: 18),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ChildProfileCard extends StatelessWidget {
  const _ChildProfileCard({
    required this.child,
    required this.weightKg,
    required this.heightCm,
    required this.onProfileTap,
  });

  final child_model.Child? child;
  final double? weightKg;
  final double? heightCm;
  final VoidCallback onProfileTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final activeChild = child;
    final isFemale = activeChild?.sex == child_model.ChildSex.female;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: palette.surface.withValues(alpha: 0.9),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: palette.surfaceBorder),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.48),
            blurRadius: 22,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Row(
        children: [
          BabyAvatar(
            name: activeChild?.name ?? '?',
            isFemale: isFemale,
            size: 74,
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  activeChild?.name ?? 'Niciun copil',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 23,
                    height: 1.08,
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  activeChild == null ? '-' : _ageLabel(activeChild.birthDate),
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
                const SizedBox(height: 6),
                SizedBox(
                  width: double.infinity,
                  child: FittedBox(
                    alignment: Alignment.centerLeft,
                    fit: BoxFit.scaleDown,
                    child: Text(
                      activeChild == null
                          ? 'Adaugă un copil pentru calendar.'
                          : _childMeta(activeChild, weightKg, heightCm),
                      maxLines: 1,
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        color: palette.textSecondary,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          OutlinedButton.icon(
            onPressed: onProfileTap,
            style: OutlinedButton.styleFrom(
              foregroundColor: palette.textPrimary,
              side: BorderSide(color: palette.surfaceBorder),
              backgroundColor: palette.mutedSurface.withValues(alpha: 0.55),
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 10),
            ),
            icon: Icon(
              Icons.person_search_outlined,
              size: 16,
              color: palette.textSecondary,
            ),
            label: Text(
              'Vezi profil',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: palette.textSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }

  static String _childMeta(
    child_model.Child child,
    double? weightKg,
    double? heightCm,
  ) {
    final weight = weightKg == null
        ? null
        : '${weightKg.toStringAsFixed(1).replaceAll('.', ',')} kg';
    final height = heightCm == null
        ? null
        : '${heightCm.toStringAsFixed(0).replaceAll('.', ',')} cm';
    final parts = [
      _longDateLabel(child.birthDate),
      if (weight != null) weight,
      if (height != null) height,
    ];
    return parts.join(' • ');
  }
}

class _NoteCard extends StatelessWidget {
  const _NoteCard();

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [palette.primarySoft, palette.surface],
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: palette.primary.withValues(alpha: 0.24)),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16),
              color: palette.surface.withValues(alpha: 0.72),
            ),
            child: Icon(Icons.event_note_rounded, color: palette.primary),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Notițe',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w900,
                    color: palette.primary,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  'Pediatrul recomandă programarea cu 1 săptămână înainte.',
                  style: TextStyle(
                    fontSize: 13,
                    height: 1.25,
                    fontWeight: FontWeight.w700,
                    color: palette.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          Icon(
            Icons.chevron_right_rounded,
            color: palette.textSecondary,
          ),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({
    required this.title,
    required this.value,
    required this.icon,
    required this.accent,
    required this.soft,
  });

  final String title;
  final String value;
  final IconData icon;
  final Color accent;
  final Color soft;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      height: 78,
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      decoration: BoxDecoration(
        color: palette.surface.withValues(alpha: 0.9),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: palette.surfaceBorder),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.3),
            blurRadius: 14,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              color: soft,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: accent, size: 19),
          ),
          const SizedBox(width: 7),
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  width: double.infinity,
                  child: FittedBox(
                    alignment: Alignment.centerLeft,
                    fit: BoxFit.scaleDown,
                    child: Text(
                      title,
                      maxLines: 1,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: palette.textSecondary,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 2),
                SizedBox(
                  width: double.infinity,
                  child: FittedBox(
                    alignment: Alignment.centerLeft,
                    fit: BoxFit.scaleDown,
                    child: Text(
                      value,
                      maxLines: 1,
                      style: TextStyle(
                        fontSize: value.length > 4 ? 16 : 20,
                        height: 1.0,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
                    ),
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

class _Section extends StatelessWidget {
  const _Section({
    required this.title,
    required this.subtitle,
    required this.child,
    this.trailing,
  });

  final String title;
  final String? subtitle;
  final Widget child;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return SizedBox(
      width: double.infinity,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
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
                    if (subtitle != null) ...[
                      const SizedBox(height: 3),
                      Text(
                        subtitle!,
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          color: palette.textSecondary,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              if (trailing != null) trailing!,
            ],
          ),
          const SizedBox(height: 12),
          child,
        ],
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState();

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 32),
      child: Center(
        child: Column(
          children: [
            Icon(Icons.vaccines_rounded, size: 34, color: palette.primary),
            const SizedBox(height: 12),
            Text(
              'Nu exista vaccinuri in acest filtru.',
              style: TextStyle(
                fontWeight: FontWeight.w800,
                color: palette.textPrimary,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'Schimba filtrul sau adauga un vaccin optional.',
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

class _BottomBar extends StatelessWidget {
  const _BottomBar({
    required this.onPressed,
  });

  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return BottomNavBar(
      currentIndex: 0,
      onHomeTap: () => Navigator.of(context).maybePop(),
      onAddTap: onPressed,
      onProfileTap: () {
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => const ConfigPage(),
          ),
        );
      },
    );
  }
}

class _VaccineTile extends StatelessWidget {
  const _VaccineTile({
    required this.item,
    required this.isLast,
    required this.onToggleDone,
    this.onEdit,
    this.onDelete,
  });

  final VaccineEntry item;
  final bool isLast;
  final VoidCallback onToggleDone;
  final VoidCallback? onEdit;
  final VoidCallback? onDelete;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final statusColor = _statusColor(palette, item);
    return Padding(
      padding: EdgeInsets.only(bottom: isLast ? 0 : 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 34,
            height: 82,
            child: Stack(
              alignment: Alignment.topCenter,
              children: [
                if (!isLast)
                  Positioned(
                    top: 26,
                    bottom: -8,
                    child: Container(
                      width: 2,
                      color: palette.surfaceBorder,
                    ),
                  ),
                Container(
                  width: 22,
                  height: 22,
                  margin: const EdgeInsets.only(top: 9),
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: item.isDone ? statusColor : palette.surface,
                    border: Border.all(color: statusColor, width: 2),
                  ),
                  child: item.isDone
                      ? const Icon(
                          Icons.check_rounded,
                          size: 14,
                          color: Colors.white,
                        )
                      : null,
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Material(
              color: Colors.transparent,
              child: InkWell(
                onTap: onToggleDone,
                borderRadius: BorderRadius.circular(18),
                child: Ink(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 10,
                  ),
                  decoration: BoxDecoration(
                    color: palette.surface.withValues(alpha: 0.92),
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: palette.surfaceBorder),
                    boxShadow: [
                      BoxShadow(
                        color: palette.surfaceShadow.withValues(alpha: 0.26),
                        blurRadius: 14,
                        offset: const Offset(0, 6),
                      ),
                    ],
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 42,
                        height: 42,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: statusColor.withValues(alpha: 0.12),
                        ),
                        child: Icon(
                          item.administration == VaccineAdministration.oral
                              ? Icons.medication_liquid_rounded
                              : Icons.vaccines_rounded,
                          color: statusColor,
                          size: 23,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '${_ageStageLabel(item.ageInMonths)} – ${item.name}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 14.5,
                                height: 1.1,
                                fontWeight: FontWeight.w900,
                                color: palette.textPrimary,
                              ),
                            ),
                            const SizedBox(height: 5),
                            Text(
                              _dateLabel(
                                item.isDone
                                    ? (item.completedAt ?? item.dueDate)
                                    : item.dueDate,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w700,
                                color: palette.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      _Badge(item: item),
                      const SizedBox(width: 2),
                      _TileActions(
                        onToggleDone: onToggleDone,
                        onEdit: onEdit,
                        onDelete: onDelete,
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _TileActions extends StatelessWidget {
  const _TileActions({
    required this.onToggleDone,
    this.onEdit,
    this.onDelete,
  });

  final VoidCallback onToggleDone;
  final VoidCallback? onEdit;
  final VoidCallback? onDelete;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final hasMenu = onEdit != null || onDelete != null;
    if (!hasMenu) {
      return Icon(
        Icons.chevron_right_rounded,
        color: palette.textSecondary,
      );
    }

    return PopupMenuButton<String>(
      padding: EdgeInsets.zero,
      icon: Icon(Icons.more_vert_rounded, color: palette.textSecondary),
      onSelected: (value) {
        switch (value) {
          case 'status':
            onToggleDone();
            return;
          case 'edit':
            onEdit?.call();
            return;
          case 'delete':
            onDelete?.call();
            return;
        }
      },
      itemBuilder: (context) => [
        const PopupMenuItem(value: 'status', child: Text('Schimbă status')),
        if (onEdit != null)
          const PopupMenuItem(value: 'edit', child: Text('Editează')),
        if (onDelete != null)
          const PopupMenuItem(value: 'delete', child: Text('Șterge')),
      ],
    );
  }
}

class _Badge extends StatelessWidget {
  const _Badge({
    required this.item,
  });

  final VaccineEntry item;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final color = _statusColor(palette, item);
    final label = item.isDone
        ? 'Efectuat'
        : _isOverdue(item)
            ? 'Întârziat'
            : _isUpcoming(item)
                ? 'În curând'
                : 'Planificat';
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w900,
          color: color,
        ),
      ),
    );
  }
}

class _DoneSheet extends StatefulWidget {
  const _DoneSheet({
    required this.item,
    required this.onSave,
    this.onPending,
  });

  final VaccineEntry item;
  final Future<void> Function(DateTime date) onSave;
  final Future<void> Function()? onPending;

  @override
  State<_DoneSheet> createState() => _DoneSheetState();
}

class _DoneSheetState extends State<_DoneSheet> {
  late DateTime _date;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _date = DateUtils.dateOnly(widget.item.completedAt ?? DateTime.now());
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Padding(
      padding: const EdgeInsets.all(12),
      child: Material(
        color: palette.surface,
        borderRadius: BorderRadius.circular(28),
        child: Padding(
          padding: const EdgeInsets.all(18),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      widget.item.isDone
                          ? 'Actualizeaza status'
                          : 'Marcheaza facut',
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
              Text(
                widget.item.name,
                style: TextStyle(
                  fontWeight: FontWeight.w800,
                  color: palette.textPrimary,
                ),
              ),
              const SizedBox(height: 16),
              InkWell(
                onTap: _saving ? null : _pickDate,
                child: Ink(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                  decoration: BoxDecoration(
                    color: palette.backgroundGradient.first,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: palette.surfaceBorder),
                  ),
                  child: Row(
                    children: [
                      Icon(Icons.calendar_month_rounded,
                          color: palette.primary),
                      const SizedBox(width: 10),
                      Text(
                        _dateLabel(_date),
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: palette.textPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: _saving ? null : _save,
                  style: FilledButton.styleFrom(
                    backgroundColor: palette.success,
                    foregroundColor: palette.surface,
                    padding: const EdgeInsets.symmetric(vertical: 15),
                  ),
                  child: const Text(
                    'Confirma',
                    style: TextStyle(fontWeight: FontWeight.w900),
                  ),
                ),
              ),
              if (widget.onPending != null) ...[
                const SizedBox(height: 10),
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton(
                    onPressed: _saving ? null : _pending,
                    child: const Text('Marcheaza ca nefacute'),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _pickDate() async {
    final next = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: DateTime.now().subtract(const Duration(days: 3650)),
      lastDate: DateTime.now().add(const Duration(days: 3650)),
    );
    if (next != null) {
      setState(() => _date = DateUtils.dateOnly(next));
    }
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    await widget.onSave(_date);
    if (mounted) Navigator.of(context).pop();
  }

  Future<void> _pending() async {
    setState(() => _saving = true);
    await widget.onPending?.call();
    if (mounted) Navigator.of(context).pop();
  }
}

class _EditorSheet extends StatefulWidget {
  const _EditorSheet({
    required this.onSave,
    this.entry,
  });

  final VaccineEntry? entry;
  final Future<void> Function({
    required String name,
    required int ageInMonths,
    required String diseases,
    required VaccineAdministration administration,
    required VaccineLocation location,
    required int painLevel,
    required DateTime dueDate,
    required List<String> sideEffects,
    String? notes,
  }) onSave;

  @override
  State<_EditorSheet> createState() => _EditorSheetState();
}

class _EditorSheetState extends State<_EditorSheet> {
  late final TextEditingController _nameController;
  late final TextEditingController _diseasesController;
  late final TextEditingController _ageController;
  late final TextEditingController _effectsController;
  late final TextEditingController _notesController;
  late VaccineAdministration _administration;
  late VaccineLocation _location;
  late DateTime _dueDate;
  late double _pain;
  String? _errorText;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final entry = widget.entry;
    _nameController = TextEditingController(text: entry?.name ?? '');
    _diseasesController = TextEditingController(text: entry?.diseases ?? '');
    _ageController =
        TextEditingController(text: (entry?.ageInMonths ?? 12).toString());
    _effectsController = TextEditingController(
        text: (entry?.sideEffects ?? const []).join(', '));
    _notesController = TextEditingController(text: entry?.notes ?? '');
    _administration = entry?.administration ?? VaccineAdministration.injection;
    _location = entry?.location ?? VaccineLocation.privateClinic;
    _dueDate = DateUtils.dateOnly(entry?.dueDate ?? DateTime.now());
    _pain = (entry?.painLevel ?? 3).toDouble();
  }

  @override
  void dispose() {
    _nameController.dispose();
    _diseasesController.dispose();
    _ageController.dispose();
    _effectsController.dispose();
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
          padding: const EdgeInsets.all(18),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      widget.entry == null
                          ? 'Vaccin optional'
                          : 'Editeaza vaccin',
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
              _Field(
                label: 'Nume',
                child: TextField(
                  controller: _nameController,
                  decoration: _input(context, errorText: _errorText),
                ),
              ),
              _Field(
                label: 'Protectie',
                child: TextField(
                  controller: _diseasesController,
                  decoration: _input(context),
                ),
              ),
              Row(
                children: [
                  Expanded(
                    child: _Field(
                      label: 'Varsta (luni)',
                      child: TextField(
                        controller: _ageController,
                        keyboardType: TextInputType.number,
                        decoration: _input(context),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _Field(
                      label: 'Data',
                      child: InkWell(
                        onTap: _saving ? null : _pickDate,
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
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  _dateLabel(_dueDate),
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
                    ),
                  ),
                ],
              ),
              Row(
                children: [
                  Expanded(
                    child: _Field(
                      label: 'Administrare',
                      child: DropdownButtonFormField<VaccineAdministration>(
                        initialValue: _administration,
                        items: const [
                          DropdownMenuItem(
                            value: VaccineAdministration.injection,
                            child: Text('Injectie'),
                          ),
                          DropdownMenuItem(
                            value: VaccineAdministration.oral,
                            child: Text('Oral'),
                          ),
                        ],
                        onChanged: _saving
                            ? null
                            : (value) {
                                if (value != null) {
                                  setState(() => _administration = value);
                                }
                              },
                        decoration: _input(context),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _Field(
                      label: 'Locatie',
                      child: DropdownButtonFormField<VaccineLocation>(
                        initialValue: _location,
                        items: const [
                          DropdownMenuItem(
                            value: VaccineLocation.familyDoctor,
                            child: Text('Medic familie'),
                          ),
                          DropdownMenuItem(
                            value: VaccineLocation.privateClinic,
                            child: Text('Clinica privata'),
                          ),
                          DropdownMenuItem(
                            value: VaccineLocation.hospital,
                            child: Text('Spital'),
                          ),
                          DropdownMenuItem(
                            value: VaccineLocation.pediatricsOffice,
                            child: Text('Pediatrie'),
                          ),
                        ],
                        onChanged: _saving
                            ? null
                            : (value) {
                                if (value != null) {
                                  setState(() => _location = value);
                                }
                              },
                        decoration: _input(context),
                      ),
                    ),
                  ),
                ],
              ),
              _Field(
                label: 'Reactii adverse',
                child: TextField(
                  controller: _effectsController,
                  decoration: _input(context),
                ),
              ),
              _Field(
                label: 'Nivel durere ${_pain.round()}/10',
                child: Slider(
                  value: _pain,
                  min: 1,
                  max: 10,
                  divisions: 9,
                  activeColor: palette.warning,
                  onChanged:
                      _saving ? null : (value) => setState(() => _pain = value),
                ),
              ),
              _Field(
                label: 'Note',
                child: TextField(
                  controller: _notesController,
                  minLines: 2,
                  maxLines: 3,
                  decoration: _input(context),
                ),
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: _saving ? null : _save,
                  style: FilledButton.styleFrom(
                    backgroundColor: palette.primary,
                    foregroundColor: palette.surface,
                    padding: const EdgeInsets.symmetric(vertical: 15),
                  ),
                  child: Text(
                    widget.entry == null ? 'Salveaza' : 'Actualizeaza',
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
    final next = await showDatePicker(
      context: context,
      initialDate: _dueDate,
      firstDate: DateTime.now().subtract(const Duration(days: 3650)),
      lastDate: DateTime.now().add(const Duration(days: 3650)),
    );
    if (next != null) {
      setState(() => _dueDate = DateUtils.dateOnly(next));
    }
  }

  Future<void> _save() async {
    final name = _nameController.text.trim();
    final diseases = _diseasesController.text.trim();
    final ageInMonths = int.tryParse(_ageController.text.trim());
    if (name.isEmpty || diseases.isEmpty || ageInMonths == null) {
      setState(() => _errorText = 'Completeaza campurile obligatorii.');
      return;
    }

    setState(() {
      _errorText = null;
      _saving = true;
    });

    final sideEffects = _effectsController.text
        .split(',')
        .map((item) => item.trim())
        .where((item) => item.isNotEmpty)
        .toList(growable: false);

    await widget.onSave(
      name: name,
      ageInMonths: ageInMonths,
      diseases: diseases,
      administration: _administration,
      location: _location,
      painLevel: _pain.round(),
      dueDate: _dueDate,
      sideEffects: sideEffects,
      notes: _notesController.text.trim().isEmpty
          ? null
          : _notesController.text.trim(),
    );
    if (mounted) Navigator.of(context).pop();
  }
}

class _Field extends StatelessWidget {
  const _Field({
    required this.label,
    required this.child,
  });

  final String label;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.4,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 8),
          child,
        ],
      ),
    );
  }
}

InputDecoration _input(
  BuildContext context, {
  String? errorText,
}) {
  final palette = context.dashboardPalette;
  return InputDecoration(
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

Color _statusColor(DashboardPalette palette, VaccineEntry item) {
  if (item.isDone) return palette.success;
  if (_isOverdue(item)) return palette.danger;
  if (_isUpcoming(item)) return palette.primary;
  return palette.warning;
}

bool _isOverdue(VaccineEntry item) {
  final due = DateUtils.dateOnly(item.dueDate);
  final today = DateUtils.dateOnly(DateTime.now());
  return !item.isDone && due.isBefore(today);
}

bool _isUpcoming(VaccineEntry item) {
  final days = item.dueDate.difference(DateTime.now()).inDays;
  return !item.isDone && days <= 30;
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

String _longDateLabel(DateTime date) {
  final month = switch (date.month) {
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
  return '${date.day} $month ${date.year}';
}

String _ageStageLabel(int ageInMonths) {
  if (ageInMonths <= 0) {
    return 'La naștere';
  }
  if (ageInMonths == 1) {
    return '1 lună';
  }
  return '$ageInMonths luni';
}

String _ageLabel(DateTime birthDate) {
  final now = DateTime.now();
  final months =
      ((now.year - birthDate.year) * 12 + now.month - birthDate.month)
          .clamp(0, 240)
          .toInt();
  if (months < 12) {
    return months == 1 ? '1 lună' : '$months luni';
  }

  final years = months ~/ 12;
  return years == 1 ? '1 an' : '$years ani';
}
