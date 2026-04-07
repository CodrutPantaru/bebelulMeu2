import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/children/domain/models/child.dart';
import 'package:bebelul_meu_mobile/features/dashboard/domain/models/dashboard_activity.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_quick_action_sheets.dart';
import 'package:flutter/material.dart';

class DiaperHistoryPage extends StatefulWidget {
  const DiaperHistoryPage({super.key});

  @override
  State<DiaperHistoryPage> createState() => _DiaperHistoryPageState();
}

class _DiaperHistoryPageState extends State<DiaperHistoryPage> {
  DiaperChangeType? _filter;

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
    final diaperChanges = activeChild == null
        ? const <DiaperChangeEntry>[]
        : controller.diaperChangesForChild(activeChild.id);
    final filtered = _filter == null
        ? diaperChanges
        : diaperChanges
            .where((item) => item.type == _filter)
            .toList(growable: false);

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
                title: 'Istoric scutece',
                subtitle: activeChild == null
                    ? 'Niciun copil selectat'
                    : 'Toate schimbarile pentru ${activeChild.name}',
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
                          _SummaryRow(entries: diaperChanges),
                          const SizedBox(height: 18),
                          _FilterRow(
                            value: _filter,
                            onChanged: (value) =>
                                setState(() => _filter = value),
                          ),
                          const SizedBox(height: 18),
                          if (activeChild == null)
                            const _EmptyState(
                              title: 'Selecteaza un copil',
                              subtitle:
                                  'Alege copilul pentru care vrei sa vezi istoricul scutecelor.',
                            )
                          else if (filtered.isEmpty)
                            _EmptyState(
                              title: _filter == null
                                  ? 'Nu exista schimbari salvate'
                                  : 'Nu exista schimbari pentru filtrul ales',
                              subtitle:
                                  'Adauga o schimbare noua din butonul de jos.',
                            )
                          else
                            _SectionCard(
                              title: 'Istoric',
                              subtitle: filtered.length == 1
                                  ? '1 inregistrare'
                                  : '${filtered.length} inregistrari',
                              child: Column(
                                children: [
                                  for (var index = 0;
                                      index < filtered.length;
                                      index++)
                                    _HistoryTile(
                                      entry: filtered[index],
                                      isLast: index == filtered.length - 1,
                                      onDelete: () => _confirmDelete(
                                        filtered[index].id,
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
                label: 'Adauga schimbare',
                onPressed: activeChild == null ? null : _openQuickAdd,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _openQuickAdd() async {
    final controller = AppScope.of(context);
    final child = controller.activeChild;
    if (child == null) {
      return;
    }

    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) {
        return QuickDiaperSheet(
          childName: child.name,
          onSubmit: ({
            required DiaperChangeType type,
            String? notes,
          }) async {
            await controller.addDiaperChange(
              childId: child.id,
              type: type,
              notes: notes,
            );
          },
        );
      },
    );

    if (saved == true && mounted) {
      final palette = context.dashboardPalette;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: const Text('Schimbarea a fost salvata.'),
          backgroundColor: palette.textPrimary,
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  Future<void> _confirmDelete(String id) async {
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
            'Actiunea nu poate fi anulata.',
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
              style: FilledButton.styleFrom(backgroundColor: palette.danger),
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: const Text('Sterge'),
            ),
          ],
        );
      },
    );

    if (confirmed == true) {
      await controller.deleteDiaperChange(id);
    }
  }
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
      subtitle: 'Schimba rapid copilul activ',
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
                        isSelected ? palette.primary : palette.successSoft,
                    child: Text(
                      child.name.characters.first.toUpperCase(),
                      style: TextStyle(
                        fontWeight: FontWeight.w900,
                        color: isSelected ? palette.surface : palette.success,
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

class _SummaryRow extends StatelessWidget {
  const _SummaryRow({
    required this.entries,
  });

  final List<DiaperChangeEntry> entries;

  @override
  Widget build(BuildContext context) {
    final wetCount =
        entries.where((item) => item.type == DiaperChangeType.wet).length;
    final poopCount =
        entries.where((item) => item.type == DiaperChangeType.poop).length;
    final dryCount =
        entries.where((item) => item.type == DiaperChangeType.dry).length;

    return Wrap(
      spacing: 12,
      runSpacing: 12,
      children: [
        _SummaryCard(
          title: 'Total',
          value: '${entries.length}',
          accent: context.dashboardPalette.primary,
          softAccent: context.dashboardPalette.primarySoft,
        ),
        _SummaryCard(
          title: 'Umede',
          value: '$wetCount',
          accent: context.dashboardPalette.success,
          softAccent: context.dashboardPalette.successSoft,
        ),
        _SummaryCard(
          title: 'Murdare',
          value: '$poopCount',
          accent: context.dashboardPalette.warning,
          softAccent: context.dashboardPalette.warningSoft,
        ),
        _SummaryCard(
          title: 'Uscate',
          value: '$dryCount',
          accent: context.dashboardPalette.secondary,
          softAccent: context.dashboardPalette.secondarySoft,
        ),
      ],
    );
  }
}

class _SummaryCard extends StatelessWidget {
  const _SummaryCard({
    required this.title,
    required this.value,
    required this.accent,
    required this.softAccent,
  });

  final String title;
  final String value;
  final Color accent;
  final Color softAccent;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      width: 150,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: softAccent,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title.toUpperCase(),
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.6,
              color: accent,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            value,
            style: TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
        ],
      ),
    );
  }
}

class _FilterRow extends StatelessWidget {
  const _FilterRow({
    required this.value,
    required this.onChanged,
  });

  final DiaperChangeType? value;
  final ValueChanged<DiaperChangeType?> onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final filters = <(DiaperChangeType?, String)>[
      (null, 'Toate'),
      (DiaperChangeType.wet, 'Umed'),
      (DiaperChangeType.poop, 'Murdar'),
      (DiaperChangeType.dry, 'Uscat'),
    ];

    return Wrap(
      spacing: 10,
      runSpacing: 10,
      children: filters.map((filter) {
        final selected = filter.$1 == value;
        return InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () => onChanged(filter.$1),
          child: Ink(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: selected ? palette.primarySoft : palette.surface,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: selected ? palette.primary : palette.surfaceBorder,
              ),
            ),
            child: Text(
              filter.$2,
              style: TextStyle(
                fontWeight: FontWeight.w800,
                color: selected ? palette.primary : palette.textSecondary,
              ),
            ),
          ),
        );
      }).toList(growable: false),
    );
  }
}

class _HistoryTile extends StatelessWidget {
  const _HistoryTile({
    required this.entry,
    required this.isLast,
    required this.onDelete,
  });

  final DiaperChangeEntry entry;
  final bool isLast;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final (label, accent, softAccent, icon) = switch (entry.type) {
      DiaperChangeType.wet => (
          'Umed',
          palette.success,
          palette.successSoft,
          Icons.water_drop_rounded,
        ),
      DiaperChangeType.poop => (
          'Murdar',
          palette.warning,
          palette.warningSoft,
          Icons.checkroom_rounded,
        ),
      DiaperChangeType.dry => (
          'Uscat',
          palette.secondary,
          palette.secondarySoft,
          Icons.circle_outlined,
        ),
    };
    final timestamp = entry.occurredAt;

    return Padding(
      padding: EdgeInsets.only(bottom: isLast ? 0 : 12),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: palette.backgroundGradient.first,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: palette.surfaceBorder),
        ),
        child: Row(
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
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w900,
                      color: palette.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    _formatDateTime(timestamp),
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: palette.textSecondary,
                    ),
                  ),
                  if ((entry.notes ?? '').isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(
                      entry.notes!,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                ],
              ),
            ),
            IconButton(
              onPressed: onDelete,
              icon: Icon(
                Icons.delete_outline_rounded,
                color: palette.danger,
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _formatDateTime(DateTime value) {
    return '${value.day.toString().padLeft(2, '0')}/${value.month.toString().padLeft(2, '0')}/${value.year} ${value.hour.toString().padLeft(2, '0')}:${value.minute.toString().padLeft(2, '0')}';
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
  });

  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return _SectionCard(
      title: title,
      subtitle: subtitle,
      child: Center(
        child: Container(
          width: 72,
          height: 72,
          decoration: BoxDecoration(
            color: palette.successSoft,
            borderRadius: BorderRadius.circular(22),
          ),
          child: Icon(
            Icons.baby_changing_station_rounded,
            size: 34,
            color: palette.success,
          ),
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
