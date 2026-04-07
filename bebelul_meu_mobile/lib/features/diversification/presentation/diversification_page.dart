import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/diversification/domain/models/diversification_entry.dart';
import 'package:flutter/material.dart';

class DiversificationPage extends StatefulWidget {
  const DiversificationPage({super.key});

  @override
  State<DiversificationPage> createState() => _DiversificationPageState();
}

class _DiversificationPageState extends State<DiversificationPage> {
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
    final foods = child == null
        ? const <DiversificationFoodEntry>[]
        : controller.diversificationFoodsForChild(child.id);
    final record = child == null
        ? null
        : controller.diversificationRecordForChild(child.id);
    final ageMonths = child == null ? 0 : _ageMonths(child.birthDate);
    final readiness = _readiness(ageMonths, record);
    final currentStage = _currentStage(ageMonths);
    final currentFoods = foods
        .where((item) => item.stage == currentStage)
        .toList(growable: false);
    final likedCount = currentFoods.where((item) => item.liked).length;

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
                title: 'Diversificare',
                subtitle: child == null
                    ? 'Niciun copil selectat'
                    : 'Progresul alimentar pentru ${child.name}',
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
                          _ReadinessCard(
                            readiness: readiness,
                            ageMonths: ageMonths,
                            currentStage: currentStage,
                            onStart: child == null ||
                                    readiness == _Readiness.tooEarly
                                ? null
                                : () =>
                                    controller.startDiversification(child.id),
                          ),
                          const SizedBox(height: 16),
                          Wrap(
                            spacing: 12,
                            runSpacing: 12,
                            children: [
                              _StatCard(
                                title: 'Stadiu',
                                value: _stageLabel(currentStage),
                                caption: _stageDescription(currentStage),
                                icon: Icons.timeline_rounded,
                                accent: palette.primary,
                                soft: palette.primarySoft,
                              ),
                              _StatCard(
                                title: 'Alimente',
                                value: '${foods.length}',
                                caption: 'Introduse pana acum',
                                icon: Icons.restaurant_menu_rounded,
                                accent: palette.success,
                                soft: palette.successSoft,
                              ),
                              _StatCard(
                                title: 'Acceptate',
                                value: '$likedCount/${currentFoods.length}',
                                caption: 'In stadiul curent',
                                icon: Icons.favorite_rounded,
                                accent: palette.warning,
                                soft: palette.warningSoft,
                              ),
                            ],
                          ),
                          const SizedBox(height: 18),
                          _Section(
                            title: 'Recomandari',
                            subtitle:
                                'Alimente potrivite pentru ${_stageLabel(currentStage)}',
                            child: Wrap(
                              spacing: 10,
                              runSpacing: 10,
                              children: [
                                for (final item
                                    in _recommendedFoods(currentStage))
                                  _Chip(label: item),
                              ],
                            ),
                          ),
                          const SizedBox(height: 18),
                          _Section(
                            title: 'Istoric alimente',
                            subtitle: foods.isEmpty
                                ? 'Nu exista alimente introduse'
                                : '${foods.length} alimente salvate',
                            trailing: child == null
                                ? null
                                : TextButton.icon(
                                    onPressed: () => _openEditor(context),
                                    icon: const Icon(Icons.add_rounded),
                                    label: const Text('Adauga'),
                                  ),
                            child: foods.isEmpty
                                ? const _EmptyState()
                                : Column(
                                    children: [
                                      for (var index = 0;
                                          index < foods.length;
                                          index++)
                                        _FoodTile(
                                          item: foods[index],
                                          isLast: index == foods.length - 1,
                                          onLike: () => controller
                                              .markFoodLiked(foods[index].id),
                                          onReject: () =>
                                              controller.markFoodRejected(
                                                  foods[index].id),
                                          onEdit: () => _openEditor(context,
                                              entry: foods[index]),
                                          onDelete: () =>
                                              _confirmDelete(foods[index].id),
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
                  onPressed: child == null ? null : () => _openEditor(context)),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _openEditor(
    BuildContext context, {
    DiversificationFoodEntry? entry,
  }) async {
    final controller = AppScope.of(context);
    final child = controller.activeChild;
    if (child == null) return;
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _EditorSheet(
        entry: entry,
        initialStage: _currentStage(_ageMonths(child.birthDate)),
        onSave: ({
          required String name,
          required String category,
          required FoodStage stage,
          required List<String> allergens,
          String? notes,
        }) {
          if (entry == null) {
            return controller.addDiversificationFood(
              childId: child.id,
              name: name,
              category: category,
              stage: stage,
              allergens: allergens,
              notes: notes,
            );
          }
          return controller.updateDiversificationFood(
            id: entry.id,
            name: name,
            category: category,
            stage: stage,
            allergens: allergens,
            notes: notes,
          );
        },
      ),
    );
  }

  Future<void> _confirmDelete(String id) async {
    final controller = AppScope.of(context);
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Stergi alimentul?'),
        content: const Text('Intrarea va fi eliminata din istoric.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Renunta'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Sterge'),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      await controller.deleteDiversificationFood(id);
    }
  }
}

enum _Readiness { tooEarly, ready, started }

class _Header extends StatelessWidget {
  const _Header({
    required this.title,
    required this.subtitle,
  });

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

class _ReadinessCard extends StatelessWidget {
  const _ReadinessCard({
    required this.readiness,
    required this.ageMonths,
    required this.currentStage,
    required this.onStart,
  });

  final _Readiness readiness;
  final int ageMonths;
  final FoodStage currentStage;
  final VoidCallback? onStart;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final config = switch (readiness) {
      _Readiness.tooEarly => (
          'Prea devreme pentru diversificare',
          'Recomandarea este sa astepti pana dupa 4 luni.',
          palette.danger,
          palette.dangerSoft,
        ),
      _Readiness.ready => (
          'Copilul este pregatit',
          'Poti incepe introducerea primelor alimente.',
          palette.warning,
          palette.warningSoft,
        ),
      _Readiness.started => (
          'Diversificare inceputa',
          'Stadiul curent este ${_stageLabel(currentStage)}.',
          palette.success,
          palette.successSoft,
        ),
    };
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
            config.$1,
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            config.$2,
            style: TextStyle(
              fontWeight: FontWeight.w600,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              _Chip(
                  label: '$ageMonths luni',
                  color: config.$4,
                  textColor: config.$3),
              _Chip(
                label: _stageLabel(currentStage),
                color: palette.primarySoft,
                textColor: palette.primary,
              ),
            ],
          ),
          if (onStart != null && readiness != _Readiness.started) ...[
            const SizedBox(height: 14),
            FilledButton(
              onPressed: onStart,
              style: FilledButton.styleFrom(
                backgroundColor: config.$3,
                foregroundColor: Colors.white,
              ),
              child: const Text(
                'Incepe diversificarea',
                style: TextStyle(fontWeight: FontWeight.w900),
              ),
            ),
          ],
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
          const SizedBox(height: 16),
          child,
        ],
      ),
    );
  }
}

class _Chip extends StatelessWidget {
  const _Chip({
    required this.label,
    this.color,
    this.textColor,
  });

  final String label;
  final Color? color;
  final Color? textColor;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: color ?? palette.backgroundGradient.first,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w800,
          color: textColor ?? palette.textPrimary,
        ),
      ),
    );
  }
}

class _FoodTile extends StatelessWidget {
  const _FoodTile({
    required this.item,
    required this.isLast,
    required this.onLike,
    required this.onReject,
    required this.onEdit,
    required this.onDelete,
  });

  final DiversificationFoodEntry item;
  final bool isLast;
  final VoidCallback onLike;
  final VoidCallback onReject;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final statusColor = item.liked
        ? palette.success
        : item.rejected
            ? palette.danger
            : palette.warning;
    final statusLabel = item.liked
        ? 'Acceptat'
        : item.rejected
            ? 'Respins'
            : 'In testare';
    return Padding(
      padding: EdgeInsets.only(bottom: isLast ? 0 : 12),
      child: Container(
        width: double.infinity,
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
                        child: Text(
                          item.name,
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w900,
                            color: palette.textPrimary,
                          ),
                        ),
                      ),
                      _Chip(
                          label: statusLabel,
                          color: statusColor.withValues(alpha: 0.14),
                          textColor: statusColor),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _Chip(label: item.category),
                      _Chip(label: _stageLabel(item.stage)),
                      if (item.allergens.isNotEmpty)
                        _Chip(label: item.allergens.join(', ')),
                    ],
                  ),
                  if ((item.notes ?? '').trim().isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Text(
                      item.notes!,
                      style: TextStyle(
                        fontWeight: FontWeight.w600,
                        color: palette.textSecondary,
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
                  onPressed: onLike,
                  style: IconButton.styleFrom(
                      backgroundColor: palette.successSoft),
                  icon:
                      Icon(Icons.thumb_up_alt_rounded, color: palette.success),
                ),
                const SizedBox(height: 8),
                IconButton(
                  onPressed: onReject,
                  style:
                      IconButton.styleFrom(backgroundColor: palette.dangerSoft),
                  icon:
                      Icon(Icons.thumb_down_alt_rounded, color: palette.danger),
                ),
                const SizedBox(height: 8),
                IconButton(
                  onPressed: onEdit,
                  style: IconButton.styleFrom(
                      backgroundColor: palette.primarySoft),
                  icon: Icon(Icons.edit_rounded, color: palette.primary),
                ),
                const SizedBox(height: 8),
                IconButton(
                  onPressed: onDelete,
                  style: IconButton.styleFrom(
                      backgroundColor: palette.warningSoft),
                  icon: Icon(Icons.delete_outline_rounded,
                      color: palette.warning),
                ),
              ],
            ),
          ],
        ),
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
      padding: const EdgeInsets.symmetric(vertical: 28),
      child: Center(
        child: Column(
          children: [
            Icon(Icons.restaurant_menu_rounded,
                size: 34, color: palette.primary),
            const SizedBox(height: 12),
            Text(
              'Nu exista alimente salvate.',
              style: TextStyle(
                fontWeight: FontWeight.w800,
                color: palette.textPrimary,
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
            icon: const Icon(Icons.add_rounded),
            label: const Text(
              'Adauga aliment',
              style: TextStyle(fontWeight: FontWeight.w900),
            ),
          ),
        ),
      ),
    );
  }
}

class _EditorSheet extends StatefulWidget {
  const _EditorSheet({
    required this.initialStage,
    required this.onSave,
    this.entry,
  });

  final DiversificationFoodEntry? entry;
  final FoodStage initialStage;
  final Future<void> Function({
    required String name,
    required String category,
    required FoodStage stage,
    required List<String> allergens,
    String? notes,
  }) onSave;

  @override
  State<_EditorSheet> createState() => _EditorSheetState();
}

class _EditorSheetState extends State<_EditorSheet> {
  late final TextEditingController _nameController;
  late final TextEditingController _categoryController;
  late final TextEditingController _allergensController;
  late final TextEditingController _notesController;
  late FoodStage _stage;
  String? _errorText;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(text: widget.entry?.name ?? '');
    _categoryController =
        TextEditingController(text: widget.entry?.category ?? '');
    _allergensController = TextEditingController(
        text: (widget.entry?.allergens ?? const []).join(', '));
    _notesController = TextEditingController(text: widget.entry?.notes ?? '');
    _stage = widget.entry?.stage ?? widget.initialStage;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _categoryController.dispose();
    _allergensController.dispose();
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
                      widget.entry == null ? 'Aliment nou' : 'Editeaza aliment',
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
              const SizedBox(height: 8),
              TextField(
                controller: _nameController,
                decoration:
                    _input(context, label: 'Nume', errorText: _errorText),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _categoryController,
                decoration: _input(context, label: 'Categorie'),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<FoodStage>(
                initialValue: _stage,
                items: FoodStage.values
                    .map(
                      (stage) => DropdownMenuItem(
                        value: stage,
                        child: Text(_stageLabel(stage)),
                      ),
                    )
                    .toList(growable: false),
                onChanged: (value) {
                  if (value != null) setState(() => _stage = value);
                },
                decoration: _input(context, label: 'Stadiu'),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _allergensController,
                decoration: _input(context, label: 'Alergeni'),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _notesController,
                minLines: 2,
                maxLines: 3,
                decoration: _input(context, label: 'Note'),
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: _save,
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

  Future<void> _save() async {
    final name = _nameController.text.trim();
    final category = _categoryController.text.trim();
    if (name.isEmpty || category.isEmpty) {
      setState(() => _errorText = 'Completeaza numele si categoria.');
      return;
    }
    await widget.onSave(
      name: name,
      category: category,
      stage: _stage,
      allergens: _allergensController.text
          .split(',')
          .map((item) => item.trim())
          .where((item) => item.isNotEmpty)
          .toList(growable: false),
      notes: _notesController.text.trim().isEmpty
          ? null
          : _notesController.text.trim(),
    );
    if (mounted) Navigator.of(context).pop();
  }
}

InputDecoration _input(
  BuildContext context, {
  required String label,
  String? errorText,
}) {
  final palette = context.dashboardPalette;
  return InputDecoration(
    labelText: label,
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

int _ageMonths(DateTime birthDate) {
  final now = DateTime.now();
  final monthDelta =
      (now.year - birthDate.year) * 12 + now.month - birthDate.month;
  return monthDelta < 0 ? 0 : monthDelta;
}

_Readiness _readiness(int ageMonths, DiversificationRecord? record) {
  if (record?.startedAt != null) return _Readiness.started;
  if (ageMonths >= 4) return _Readiness.ready;
  return _Readiness.tooEarly;
}

FoodStage _currentStage(int ageMonths) {
  if (ageMonths < 6) return FoodStage.stage1;
  if (ageMonths < 8) return FoodStage.stage2;
  if (ageMonths < 12) return FoodStage.stage3;
  return FoodStage.stage4;
}

String _stageLabel(FoodStage stage) {
  return switch (stage) {
    FoodStage.stage1 => 'Stadiul 1',
    FoodStage.stage2 => 'Stadiul 2',
    FoodStage.stage3 => 'Stadiul 3',
    FoodStage.stage4 => 'Stadiul 4',
  };
}

String _stageDescription(FoodStage stage) {
  return switch (stage) {
    FoodStage.stage1 => 'Texturi foarte fine, 4-6 luni',
    FoodStage.stage2 => 'Piureuri si alimente moi, 6-8 luni',
    FoodStage.stage3 => 'Texturi mai variate, 8-12 luni',
    FoodStage.stage4 => 'Mese de familie, 12+ luni',
  };
}

List<String> _recommendedFoods(FoodStage stage) {
  return switch (stage) {
    FoodStage.stage1 => ['Morcov', 'Dovlecel', 'Cartof dulce', 'Orez'],
    FoodStage.stage2 => ['Mar', 'Para', 'Pui', 'Banana'],
    FoodStage.stage3 => ['Somon', 'Oua', 'Brocolli', 'Cod'],
    FoodStage.stage4 => ['Iaurt', 'Linte', 'Branza', 'Fasole'],
  };
}
