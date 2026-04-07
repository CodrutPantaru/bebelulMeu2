import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/useful_numbers/domain/models/useful_number.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

class UsefulNumbersPage extends StatefulWidget {
  const UsefulNumbersPage({super.key});

  @override
  State<UsefulNumbersPage> createState() => _UsefulNumbersPageState();
}

class _UsefulNumbersPageState extends State<UsefulNumbersPage> {
  UsefulNumberCategory? _selectedCategory;

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;
    final items = _filteredNumbers(controller.usefulNumbers);

    return Scaffold(
      backgroundColor: Colors.transparent,
      appBar: AppBar(
        title: const Text('Numere utile'),
        backgroundColor: palette.surface,
        foregroundColor: palette.textPrimary,
        elevation: 0,
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _showEditor,
        backgroundColor: palette.primary,
        foregroundColor: Colors.white,
        label: const Text('Adauga'),
        icon: const Icon(Icons.add_rounded),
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
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 96),
          children: [
            _HeroCard(
              totalCount: controller.usefulNumbers.length,
              emergencyCount: controller.usefulNumbers
                  .where(
                    (item) => item.category == UsefulNumberCategory.emergency,
                  )
                  .length,
            ),
            const SizedBox(height: 18),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: [
                _CategoryChip(
                  label: 'Toate',
                  selected: _selectedCategory == null,
                  onTap: () => setState(() => _selectedCategory = null),
                ),
                for (final category in UsefulNumberCategory.values)
                  _CategoryChip(
                    label: _categoryLabel(category),
                    selected: _selectedCategory == category,
                    onTap: () => setState(() => _selectedCategory = category),
                  ),
              ],
            ),
            const SizedBox(height: 18),
            for (final item in items) ...[
              _NumberCard(
                item: item,
                onCall: () => _callNumber(item.number),
                onCopy: () => _copyNumber(item.number),
                onEdit: item.isCustom ? () => _showEditor(item: item) : null,
                onDelete: item.isCustom
                    ? () => controller.deleteUsefulNumber(item.id)
                    : null,
              ),
              const SizedBox(height: 12),
            ],
          ],
        ),
      ),
    );
  }

  List<UsefulNumber> _filteredNumbers(List<UsefulNumber> items) {
    final filtered = _selectedCategory == null
        ? items.toList(growable: false)
        : items.where((item) => item.category == _selectedCategory).toList();
    filtered.sort((left, right) {
      if (left.isCustom != right.isCustom) {
        return left.isCustom ? -1 : 1;
      }
      return left.title.toLowerCase().compareTo(right.title.toLowerCase());
    });
    return filtered;
  }

  Future<void> _showEditor({UsefulNumber? item}) async {
    final controller = AppScope.of(context);
    final titleController = TextEditingController(text: item?.title ?? '');
    final numberController = TextEditingController(text: item?.number ?? '');
    var selectedCategory = item?.category ?? UsefulNumberCategory.other;
    var selectedAccent = item?.accent ?? UsefulNumberAccent.blue;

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
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 20),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item == null ? 'Numar nou' : 'Editeaza numar',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 16),
                    _InputField(controller: titleController, label: 'Titlu'),
                    const SizedBox(height: 12),
                    _InputField(
                      controller: numberController,
                      label: 'Numar',
                      keyboardType: TextInputType.phone,
                    ),
                    const SizedBox(height: 14),
                    Text(
                      'Categorie',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: palette.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (final category in UsefulNumberCategory.values)
                          _CategoryChip(
                            label: _categoryLabel(category),
                            selected: selectedCategory == category,
                            onTap: () => setModalState(
                              () => selectedCategory = category,
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    Text(
                      'Accent',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: palette.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (final accent in UsefulNumberAccent.values)
                          _AccentChip(
                            accent: accent,
                            selected: selectedAccent == accent,
                            onTap: () => setModalState(
                              () => selectedAccent = accent,
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 20),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton(
                        onPressed: () async {
                          final title = titleController.text.trim();
                          final number = numberController.text.trim();
                          if (title.isEmpty || number.isEmpty) {
                            return;
                          }
                          if (item == null) {
                            await controller.addUsefulNumber(
                              title: title,
                              number: number,
                              category: selectedCategory,
                              accent: selectedAccent,
                            );
                          } else {
                            await controller.updateUsefulNumber(
                              id: item.id,
                              title: title,
                              number: number,
                              category: selectedCategory,
                              accent: selectedAccent,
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

    titleController.dispose();
    numberController.dispose();

    if (saved == true && mounted) {
      _showSnackBar('Numarul a fost salvat.');
    }
  }

  Future<void> _callNumber(String number) async {
    final uri = Uri(scheme: 'tel', path: number.replaceAll(' ', ''));
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
      return;
    }
    if (mounted) {
      _showSnackBar('Apelul nu este disponibil pe dispozitivul curent.');
    }
  }

  Future<void> _copyNumber(String number) async {
    await Clipboard.setData(ClipboardData(text: number));
    if (mounted) {
      _showSnackBar('Numarul a fost copiat.');
    }
  }

  void _showSnackBar(String message) {
    final palette = context.dashboardPalette;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        behavior: SnackBarBehavior.floating,
        backgroundColor: palette.textPrimary,
      ),
    );
  }

  String _categoryLabel(UsefulNumberCategory category) {
    return switch (category) {
      UsefulNumberCategory.medical => 'Medical',
      UsefulNumberCategory.emergency => 'Urgenta',
      UsefulNumberCategory.support => 'Suport',
      UsefulNumberCategory.other => 'Altele',
    };
  }
}

class _HeroCard extends StatelessWidget {
  const _HeroCard({
    required this.totalCount,
    required this.emergencyCount,
  });

  final int totalCount;
  final int emergencyCount;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: LinearGradient(colors: palette.resourcesGradient),
        border: Border.all(color: palette.resourcesBorder),
      ),
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Contacte rapide pentru urgente si sprijin',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w900,
              color: palette.resourcesTitle,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            '$emergencyCount urgente • $totalCount contacte disponibile',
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

class _NumberCard extends StatelessWidget {
  const _NumberCard({
    required this.item,
    required this.onCall,
    required this.onCopy,
    this.onEdit,
    this.onDelete,
  });

  final UsefulNumber item;
  final VoidCallback onCall;
  final VoidCallback onCopy;
  final VoidCallback? onEdit;
  final VoidCallback? onDelete;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final colors = _accentColors(palette, item.accent);

    return Container(
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: colors.$2),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.65),
            blurRadius: 12,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: colors.$1,
                ),
                child: Icon(Icons.phone_rounded, color: colors.$3),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.title,
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      item.number,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              if (item.isCustom)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: palette.primarySoft,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    'CUSTOM',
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
                  onPressed: onCopy,
                  icon: const Icon(Icons.copy_rounded),
                  label: const Text('Copiaza'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: FilledButton.icon(
                  onPressed: onCall,
                  style: FilledButton.styleFrom(
                    backgroundColor: colors.$3,
                    foregroundColor: Colors.white,
                  ),
                  icon: const Icon(Icons.call_rounded),
                  label: const Text('Apeleaza'),
                ),
              ),
            ],
          ),
          if (onEdit != null || onDelete != null) ...[
            const SizedBox(height: 10),
            Row(
              children: [
                if (onEdit != null)
                  TextButton.icon(
                    onPressed: onEdit,
                    icon: const Icon(Icons.edit_rounded),
                    label: const Text('Editeaza'),
                  ),
                if (onDelete != null)
                  TextButton.icon(
                    onPressed: onDelete,
                    icon: const Icon(Icons.delete_outline_rounded),
                    label: const Text('Sterge'),
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  (Color, Color, Color) _accentColors(
    DashboardPalette palette,
    UsefulNumberAccent accent,
  ) {
    return switch (accent) {
      UsefulNumberAccent.red => (
          palette.dangerSoft,
          palette.danger,
          palette.danger,
        ),
      UsefulNumberAccent.purple => (
          palette.secondarySoft,
          palette.secondary,
          palette.secondary,
        ),
      UsefulNumberAccent.blue => (
          palette.primarySoft,
          palette.primary,
          palette.primary,
        ),
      UsefulNumberAccent.amber => (
          palette.warningSoft,
          palette.warningBorder,
          palette.warning,
        ),
      UsefulNumberAccent.green => (
          palette.successSoft,
          palette.successBorder,
          palette.success,
        ),
      UsefulNumberAccent.pink => (
          palette.secondarySoft,
          palette.resourcesBorder,
          palette.resourcesSubtitle,
        ),
    };
  }
}

class _CategoryChip extends StatelessWidget {
  const _CategoryChip({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(999),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(999),
          color: selected ? palette.primarySoft : palette.surface,
          border: Border.all(
            color: selected ? palette.primary : palette.surfaceBorder,
          ),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w800,
            color: selected ? palette.primary : palette.textSecondary,
          ),
        ),
      ),
    );
  }
}

class _AccentChip extends StatelessWidget {
  const _AccentChip({
    required this.accent,
    required this.selected,
    required this.onTap,
  });

  final UsefulNumberAccent accent;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final color = switch (accent) {
      UsefulNumberAccent.red => palette.danger,
      UsefulNumberAccent.purple => palette.secondary,
      UsefulNumberAccent.blue => palette.primary,
      UsefulNumberAccent.amber => palette.warning,
      UsefulNumberAccent.green => palette.success,
      UsefulNumberAccent.pink => palette.resourcesSubtitle,
    };

    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 34,
        height: 34,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: color,
          border: Border.all(
            color: selected ? palette.textPrimary : Colors.white,
            width: selected ? 3 : 1.5,
          ),
        ),
      ),
    );
  }
}

class _InputField extends StatelessWidget {
  const _InputField({
    required this.controller,
    required this.label,
    this.keyboardType,
  });

  final TextEditingController controller;
  final String label;
  final TextInputType? keyboardType;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return TextField(
      controller: controller,
      keyboardType: keyboardType,
      decoration: InputDecoration(
        labelText: label,
        filled: true,
        fillColor: palette.primarySoft.withValues(alpha: 0.42),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: palette.surfaceBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: palette.surfaceBorder),
        ),
      ),
    );
  }
}
