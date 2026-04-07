import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/vaccines/domain/models/vaccine_entry.dart';
import 'package:flutter/material.dart';

enum VaccineFilter { all, upcoming, completed }

class VaccinesPage extends StatefulWidget {
  const VaccinesPage({super.key});

  @override
  State<VaccinesPage> createState() => _VaccinesPageState();
}

class _VaccinesPageState extends State<VaccinesPage> {
  VaccineFilter _filter = VaccineFilter.all;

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
    final filtered = _filteredVaccines(vaccines);
    final stats = _buildStats(vaccines);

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
                title: 'Vaccinari',
                subtitle: child == null
                    ? 'Niciun copil selectat'
                    : 'Calendar de vaccinare pentru ${child.name}',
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
                          _Hero(stats: stats),
                          const SizedBox(height: 16),
                          Wrap(
                            spacing: 12,
                            runSpacing: 12,
                            children: [
                              _StatCard(
                                title: 'Facute',
                                value: '${stats.completed}/${stats.total}',
                                caption: 'Administrate',
                                icon: Icons.verified_rounded,
                                accent: palette.success,
                                soft: palette.successSoft,
                              ),
                              _StatCard(
                                title: 'Urmeaza',
                                value: '${stats.upcoming}',
                                caption: 'In 30 zile',
                                icon: Icons.upcoming_rounded,
                                accent: palette.primary,
                                soft: palette.primarySoft,
                              ),
                              _StatCard(
                                title: 'Optionale',
                                value: '${stats.optional}',
                                caption: 'De urmarit',
                                icon: Icons.stars_rounded,
                                accent: palette.warning,
                                soft: palette.warningSoft,
                              ),
                            ],
                          ),
                          const SizedBox(height: 18),
                          _FilterChips(
                            value: _filter,
                            onChanged: (value) =>
                                setState(() => _filter = value),
                          ),
                          const SizedBox(height: 18),
                          _Section(
                            title: 'Timeline',
                            subtitle: filtered.isEmpty
                                ? 'Nu exista vaccinuri pentru filtrul selectat'
                                : '${filtered.length} vaccinuri afisate',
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

  List<VaccineEntry> _filteredVaccines(List<VaccineEntry> items) {
    switch (_filter) {
      case VaccineFilter.all:
        return items;
      case VaccineFilter.upcoming:
        return items.where((item) => !item.isDone).toList(growable: false);
      case VaccineFilter.completed:
        return items.where((item) => item.isDone).toList(growable: false);
    }
  }

  _VaccineStats _buildStats(List<VaccineEntry> items) {
    var completed = 0;
    var upcoming = 0;
    var optional = 0;
    for (final item in items) {
      if (item.isDone) completed += 1;
      if (item.isOptional) optional += 1;
      if (!item.isDone &&
          item.dueDate.difference(DateTime.now()).inDays <= 30) {
        upcoming += 1;
      }
    }
    final safeTotal = items.isEmpty ? 1 : items.length;
    return _VaccineStats(
      total: items.length,
      completed: completed,
      upcoming: upcoming,
      optional: optional,
      progress: completed / safeTotal,
    );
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
    required this.total,
    required this.completed,
    required this.upcoming,
    required this.optional,
    required this.progress,
  });

  final int total;
  final int completed;
  final int upcoming;
  final int optional;
  final double progress;
}

class _Header extends StatelessWidget {
  const _Header({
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
    required this.stats,
  });

  final _VaccineStats stats;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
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
          Text(
            'Progres vaccinare',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.5,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: Text(
                  '${(stats.progress * 100).round()}%',
                  style: TextStyle(
                    fontSize: 34,
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
              ),
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  color: palette.successSoft,
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Icon(
                  Icons.health_and_safety_rounded,
                  color: palette.success,
                  size: 34,
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            stats.total == 0
                ? 'Nu exista vaccinuri inca'
                : '${stats.completed} din ${stats.total} completate',
            style: TextStyle(
              fontWeight: FontWeight.w700,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 16),
          ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: LinearProgressIndicator(
              value: stats.progress,
              minHeight: 10,
              backgroundColor: palette.backgroundGradient.first,
              color: palette.success,
            ),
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
    required this.caption,
    required this.icon,
    required this.accent,
    required this.soft,
  });

  final String title;
  final String value;
  final String caption;
  final IconData icon;
  final Color accent;
  final Color soft;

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
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: soft,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Icon(icon, color: accent),
            ),
            const SizedBox(height: 12),
            Text(
              value,
              style: TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.w900,
                color: palette.textPrimary,
              ),
            ),
            Text(
              title,
              style: TextStyle(
                fontWeight: FontWeight.w800,
                color: palette.textPrimary,
              ),
            ),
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

class _FilterChips extends StatelessWidget {
  const _FilterChips({
    required this.value,
    required this.onChanged,
  });

  final VaccineFilter value;
  final ValueChanged<VaccineFilter> onChanged;

  @override
  Widget build(BuildContext context) {
    const filters = [
      (VaccineFilter.all, 'Toate'),
      (VaccineFilter.upcoming, 'Urmatoare'),
      (VaccineFilter.completed, 'Facute'),
    ];
    final palette = context.dashboardPalette;
    return Row(
      children: [
        for (var index = 0; index < filters.length; index++) ...[
          Expanded(
            child: InkWell(
              borderRadius: BorderRadius.circular(18),
              onTap: () => onChanged(filters[index].$1),
              child: Ink(
                padding: const EdgeInsets.symmetric(vertical: 12),
                decoration: BoxDecoration(
                  color: value == filters[index].$1
                      ? palette.primarySoft
                      : palette.surface,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(
                    color: value == filters[index].$1
                        ? palette.primary
                        : palette.surfaceBorder,
                  ),
                ),
                child: Center(
                  child: Text(
                    filters[index].$2,
                    style: TextStyle(
                      fontWeight: FontWeight.w900,
                      color: value == filters[index].$1
                          ? palette.primary
                          : palette.textSecondary,
                    ),
                  ),
                ),
              ),
            ),
          ),
          if (index != filters.length - 1) const SizedBox(width: 10),
        ],
      ],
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
  final String subtitle;
  final Widget child;
  final Widget? trailing;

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
              if (trailing != null) trailing!,
            ],
          ),
          const SizedBox(height: 18),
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
            ),
            icon: const Icon(Icons.add_rounded),
            label: const Text(
              'Adauga vaccin optional',
              style: TextStyle(fontWeight: FontWeight.w900),
            ),
          ),
        ),
      ),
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
      padding: EdgeInsets.only(bottom: isLast ? 0 : 12),
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: palette.backgroundGradient.first,
          borderRadius: BorderRadius.circular(22),
          border: Border.all(
            color: item.isDone ? palette.successBorder : palette.surfaceBorder,
          ),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 48,
              height: 48,
              decoration: BoxDecoration(
                color: statusColor.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Icon(
                item.administration == VaccineAdministration.oral
                    ? Icons.medication_rounded
                    : Icons.vaccines_rounded,
                color: statusColor,
              ),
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
                          item.name,
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w900,
                            color: palette.textPrimary,
                          ),
                        ),
                      ),
                      _Badge(item: item),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    item.diseases,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: palette.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _Meta(
                        icon: Icons.calendar_month_rounded,
                        label: _dateLabel(
                          item.isDone
                              ? (item.completedAt ?? item.dueDate)
                              : item.dueDate,
                        ),
                      ),
                      _Meta(
                        icon: Icons.place_rounded,
                        label: _locationLabel(item.location),
                      ),
                      _Meta(
                        icon: Icons.bolt_rounded,
                        label: 'Durere ${item.painLevel}/10',
                      ),
                      if (item.isOptional)
                        const _Meta(
                            icon: Icons.stars_rounded, label: 'Optional'),
                    ],
                  ),
                  if ((item.notes ?? '').trim().isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Text(
                      item.notes!,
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
                  onPressed: onToggleDone,
                  style: IconButton.styleFrom(
                    backgroundColor:
                        item.isDone ? palette.successSoft : palette.primarySoft,
                  ),
                  icon: Icon(
                    item.isDone ? Icons.check_rounded : Icons.schedule_rounded,
                    color: item.isDone ? palette.success : palette.primary,
                  ),
                ),
                if (onEdit != null) ...[
                  const SizedBox(height: 8),
                  IconButton(
                    onPressed: onEdit,
                    style: IconButton.styleFrom(
                        backgroundColor: palette.warningSoft),
                    icon: Icon(Icons.edit_rounded, color: palette.warning),
                  ),
                ],
                if (onDelete != null) ...[
                  const SizedBox(height: 8),
                  IconButton(
                    onPressed: onDelete,
                    style: IconButton.styleFrom(
                        backgroundColor: palette.dangerSoft),
                    icon: Icon(Icons.delete_outline_rounded,
                        color: palette.danger),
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
        ? 'Facut'
        : _isOverdue(item)
            ? 'Intarziat'
            : _isUpcoming(item)
                ? 'Urmeaza'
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

class _Meta extends StatelessWidget {
  const _Meta({
    required this.icon,
    required this.label,
  });

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 16, color: palette.textSecondary),
          const SizedBox(width: 6),
          Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: palette.textSecondary,
            ),
          ),
        ],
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

String _locationLabel(VaccineLocation location) {
  return switch (location) {
    VaccineLocation.familyDoctor => 'Medic familie',
    VaccineLocation.privateClinic => 'Clinica privata',
    VaccineLocation.hospital => 'Spital',
    VaccineLocation.pediatricsOffice => 'Pediatrie',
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
  return '${date.day.toString().padLeft(2, '0')} $month ${date.year}';
}
