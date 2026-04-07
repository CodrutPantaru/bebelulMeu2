import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/children/domain/models/child.dart';
import 'package:flutter/material.dart';

class ManageChildrenPage extends StatelessWidget {
  const ManageChildrenPage({super.key});

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;

    return Scaffold(
      backgroundColor: Colors.transparent,
      appBar: AppBar(
        title: const Text('Copii'),
        backgroundColor: palette.surface,
        foregroundColor: palette.textPrimary,
        elevation: 0,
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showChildEditor(context),
        backgroundColor: palette.primary,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: const Text('Adauga copil'),
      ),
      body: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: palette.backgroundGradient,
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 100),
          children: [
            _HeroCard(childCount: controller.children.length),
            const SizedBox(height: 18),
            for (final child in controller.children) ...[
              _ChildCard(
                child: child,
                isActive: controller.activeChildId == child.id,
                canDelete: controller.children.length > 1,
                onSelect: () => controller.selectActiveChild(child.id),
                onEdit: () => _showChildEditor(context, child: child),
                onDelete: controller.children.length > 1
                    ? () => _confirmDelete(context, child)
                    : null,
              ),
              const SizedBox(height: 12),
            ],
          ],
        ),
      ),
    );
  }

  Future<void> _showChildEditor(
    BuildContext context, {
    Child? child,
  }) async {
    final controller = AppScope.of(context);
    final nameController = TextEditingController(text: child?.name ?? '');
    var birthDate = child?.birthDate ?? DateTime.now();
    var sex = child?.sex ?? ChildSex.male;
    var country = child?.country ?? ChildCountryCode.ro;

    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) {
        final palette = context.dashboardPalette;
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Padding(
              padding: EdgeInsets.only(
                left: 16,
                right: 16,
                top: 16,
                bottom: MediaQuery.of(context).viewInsets.bottom + 16,
              ),
              child: Container(
                decoration: BoxDecoration(
                  color: palette.surface,
                  borderRadius: BorderRadius.circular(28),
                  border: Border.all(color: palette.surfaceBorder),
                ),
                padding: const EdgeInsets.all(20),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      child == null ? 'Adauga copil' : 'Editeaza copil',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: nameController,
                      decoration: const InputDecoration(
                        labelText: 'Nume',
                        border: OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 14),
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Data nasterii'),
                      subtitle: Text(_formatDate(birthDate)),
                      trailing: const Icon(Icons.calendar_today_rounded),
                      onTap: () async {
                        final picked = await showDatePicker(
                          context: context,
                          initialDate: birthDate,
                          firstDate: DateTime(2015),
                          lastDate: DateTime.now(),
                        );
                        if (picked != null) {
                          setModalState(() => birthDate = picked);
                        }
                      },
                    ),
                    const SizedBox(height: 10),
                    Text(
                      'Sex',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: palette.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 8),
                    SegmentedButton<ChildSex>(
                      showSelectedIcon: false,
                      segments: const [
                        ButtonSegment(
                          value: ChildSex.male,
                          label: Text('Baiat'),
                        ),
                        ButtonSegment(
                          value: ChildSex.female,
                          label: Text('Fata'),
                        ),
                      ],
                      selected: {sex},
                      onSelectionChanged: (selection) {
                        if (selection.isNotEmpty) {
                          setModalState(() => sex = selection.first);
                        }
                      },
                    ),
                    const SizedBox(height: 14),
                    DropdownButtonFormField<ChildCountryCode>(
                      initialValue: country,
                      decoration: const InputDecoration(
                        labelText: 'Tara',
                        border: OutlineInputBorder(),
                      ),
                      items: ChildCountryCode.values
                          .map(
                            (item) => DropdownMenuItem(
                              value: item,
                              child: Text(item.name.toUpperCase()),
                            ),
                          )
                          .toList(growable: false),
                      onChanged: (value) {
                        if (value != null) {
                          setModalState(() => country = value);
                        }
                      },
                    ),
                    const SizedBox(height: 20),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton(
                        onPressed: () async {
                          final name = nameController.text.trim();
                          if (name.isEmpty) {
                            return;
                          }
                          if (child == null) {
                            await controller.addChild(
                              name: name,
                              birthDate: birthDate,
                              sex: sex,
                              country: country,
                            );
                          } else {
                            await controller.updateChild(
                              id: child.id,
                              name: name,
                              birthDate: birthDate,
                              sex: sex,
                              country: country,
                            );
                          }
                          if (context.mounted) {
                            Navigator.of(context).pop(true);
                          }
                        },
                        style: FilledButton.styleFrom(
                          backgroundColor: palette.primary,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                        ),
                        child: const Text('Salveaza'),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );

    nameController.dispose();

    if (saved == true && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profilul copilului a fost salvat.')),
      );
    }
  }

  Future<void> _confirmDelete(BuildContext context, Child child) async {
    final controller = AppScope.of(context);
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Sterge copil'),
        content: Text('Vrei sa stergi profilul pentru ${child.name}?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Anuleaza'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Sterge'),
          ),
        ],
      ),
    );

    if (confirmed == true && context.mounted) {
      await controller.deleteChild(child.id);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Copilul a fost sters.')),
        );
      }
    }
  }

  String _formatDate(DateTime date) {
    final month = date.month.toString().padLeft(2, '0');
    final day = date.day.toString().padLeft(2, '0');
    return '$day.$month.${date.year}';
  }
}

class _HeroCard extends StatelessWidget {
  const _HeroCard({
    required this.childCount,
  });

  final int childCount;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: LinearGradient(colors: palette.resourcesGradient),
        border: Border.all(color: palette.resourcesBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Administreaza profilurile copiilor',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w900,
              color: palette.resourcesTitle,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            '$childCount profiluri salvate',
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w700,
              color: palette.resourcesSubtitle,
            ),
          ),
        ],
      ),
    );
  }
}

class _ChildCard extends StatelessWidget {
  const _ChildCard({
    required this.child,
    required this.isActive,
    required this.canDelete,
    required this.onSelect,
    required this.onEdit,
    this.onDelete,
  });

  final Child child;
  final bool isActive;
  final bool canDelete;
  final VoidCallback onSelect;
  final VoidCallback onEdit;
  final VoidCallback? onDelete;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final age = _ageLabel(child.birthDate);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(
          color: isActive ? palette.primary : palette.surfaceBorder,
          width: isActive ? 1.5 : 1,
        ),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.65),
            blurRadius: 12,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            children: [
              CircleAvatar(
                radius: 24,
                backgroundColor: child.sex == ChildSex.female
                    ? palette.secondary
                    : palette.primary,
                child: Text(
                  child.name.characters.first.toUpperCase(),
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      child.name,
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '$age • ${child.country?.name.toUpperCase() ?? 'RO'}',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              if (isActive)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: palette.primarySoft,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    'ACTIV',
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      color: palette.primary,
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: onSelect,
                  icon: const Icon(Icons.check_circle_outline_rounded),
                  label: Text(isActive ? 'Selectat' : 'Selecteaza'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: FilledButton.icon(
                  onPressed: onEdit,
                  icon: const Icon(Icons.edit_rounded),
                  label: const Text('Editeaza'),
                ),
              ),
            ],
          ),
          if (canDelete && onDelete != null) ...[
            const SizedBox(height: 10),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton.icon(
                onPressed: onDelete,
                icon: const Icon(Icons.delete_outline_rounded),
                label: const Text('Sterge profil'),
              ),
            ),
          ],
        ],
      ),
    );
  }

  String _ageLabel(DateTime birthDate) {
    final now = DateTime.now();
    final months =
        (now.year - birthDate.year) * 12 + now.month - birthDate.month;
    if (months < 12) {
      return '$months luni';
    }
    final years = months ~/ 12;
    return years == 1 ? '1 an' : '$years ani';
  }
}
