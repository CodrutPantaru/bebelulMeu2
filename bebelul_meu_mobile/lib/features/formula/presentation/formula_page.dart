import 'package:bebelul_meu_mobile/app/app_controller.dart';
import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/formula/domain/models/formula_lot.dart';
import 'package:flutter/material.dart';

class FormulaPage extends StatelessWidget {
  const FormulaPage({super.key});

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;
    final activeChild = controller.activeChild;
    final lots = controller.formulaLots;
    final childLots = activeChild == null
        ? const <FormulaLot>[]
        : controller.formulaLotsForChild(activeChild.id);

    final totalPortions = childLots.fold<int>(
      0,
      (sum, item) => sum + item.stockCount,
    );
    final avgDailyUsage = childLots.fold<int>(
      0,
      (sum, item) =>
          sum + _effectiveDailyUsage(controller, item, activeChild?.id),
    );
    final daysLeft =
        avgDailyUsage <= 0 ? null : (totalPortions / avgDailyUsage).ceil();

    return Scaffold(
      backgroundColor: Colors.transparent,
      appBar: AppBar(
        title: const Text('Lapte praf'),
        backgroundColor: palette.surface,
        foregroundColor: palette.textPrimary,
        elevation: 0,
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showFormulaEditor(context),
        backgroundColor: palette.primary,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: const Text('Adauga lot'),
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
            _FormulaHeroCard(
              childName: activeChild?.name ?? 'Niciun copil selectat',
              totalPortions: totalPortions,
              avgDailyUsage: avgDailyUsage,
              daysLeft: daysLeft,
            ),
            const SizedBox(height: 18),
            if (activeChild != null && childLots.isNotEmpty) ...[
              Text(
                'Asignate copilului activ',
                style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w900,
                  color: palette.textPrimary,
                ),
              ),
              const SizedBox(height: 12),
              for (final item in childLots) ...[
                _FormulaCard(
                  item: item,
                  isAssignedToActiveChild: true,
                  avgDailyUsage:
                      _effectiveDailyUsage(controller, item, activeChild.id),
                  onRestock: () => _changeStock(context, item, increase: true),
                  onConsume: () => _changeStock(context, item, increase: false),
                  onAssign: () => controller.assignFormulaLotToChild(
                    formulaLotId: item.id,
                    childId: activeChild.id,
                  ),
                  onEdit: () => _showFormulaEditor(context, item: item),
                  onDelete: () => controller.deleteFormulaLot(item.id),
                ),
                const SizedBox(height: 12),
              ],
            ],
            Text(
              'Toate loturile',
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w900,
                color: palette.textPrimary,
              ),
            ),
            const SizedBox(height: 12),
            for (final item in lots) ...[
              _FormulaCard(
                item: item,
                isAssignedToActiveChild:
                    activeChild != null && item.usedBy.contains(activeChild.id),
                avgDailyUsage:
                    _effectiveDailyUsage(controller, item, activeChild?.id),
                onRestock: () => _changeStock(context, item, increase: true),
                onConsume: () => _changeStock(context, item, increase: false),
                onAssign: activeChild == null
                    ? null
                    : () => controller.assignFormulaLotToChild(
                          formulaLotId: item.id,
                          childId: activeChild.id,
                        ),
                onEdit: () => _showFormulaEditor(context, item: item),
                onDelete: () => controller.deleteFormulaLot(item.id),
              ),
              const SizedBox(height: 12),
            ],
          ],
        ),
      ),
    );
  }

  int _effectiveDailyUsage(
    AppController controller,
    FormulaLot item,
    String? childId,
  ) {
    if (childId == null || !item.usedBy.contains(childId)) {
      return item.avgDailyUsage;
    }
    final now = DateTime.now();
    final sevenDaysAgo = now.subtract(const Duration(days: 7));
    final formulaFeedings = controller
        .feedingsForChild(childId)
        .where((entry) => entry.type.name == 'formula')
        .where((entry) => entry.occurredAt.isAfter(sevenDaysAgo))
        .toList(growable: false);
    if (formulaFeedings.isEmpty) {
      return item.avgDailyUsage;
    }
    final totalPortions = formulaFeedings.fold<int>(
      0,
      (sum, entry) => sum + (((entry.volumeMl ?? item.doseMl) / 30).ceil()),
    );
    final usage = (totalPortions / 7).ceil();
    return usage <= 0 ? item.avgDailyUsage : usage;
  }

  Future<void> _changeStock(
    BuildContext context,
    FormulaLot item, {
    required bool increase,
  }) async {
    final amountController = TextEditingController(text: '1');
    final controller = AppScope.of(context);
    final amount = await showDialog<int>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(increase ? 'Adauga portii' : 'Consuma portii'),
        content: TextField(
          controller: amountController,
          keyboardType: TextInputType.number,
          decoration: const InputDecoration(
            labelText: 'Portii',
            border: OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('Anuleaza'),
          ),
          FilledButton(
            onPressed: () {
              Navigator.of(context).pop(int.tryParse(amountController.text));
            },
            child: const Text('Salveaza'),
          ),
        ],
      ),
    );
    amountController.dispose();

    if (amount == null || amount <= 0) {
      return;
    }

    if (increase) {
      await controller.restockFormulaLot(item.id, amount);
    } else {
      await controller.consumeFormulaLot(item.id, amount);
    }
  }

  Future<void> _showFormulaEditor(
    BuildContext context, {
    FormulaLot? item,
  }) async {
    final controller = AppScope.of(context);
    final brandController = TextEditingController(text: item?.brand ?? '');
    final variantController = TextEditingController(text: item?.variant ?? '');
    final packageCountController = TextEditingController(
      text: item?.numberOfPackages?.toString() ?? '1',
    );
    final packageGramsController = TextEditingController(
      text: item?.packageGrams?.toString() ?? '800',
    );
    final doseController = TextEditingController(
      text: item?.doseMl.toString() ?? '150',
    );
    final stockController = TextEditingController(
      text: item?.stockCount.toString() ?? '20',
    );
    final avgController = TextEditingController(
      text: item?.avgDailyUsage.toString() ?? '6',
    );
    final notesController = TextEditingController(text: item?.notes ?? '');

    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) {
        final palette = context.dashboardPalette;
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
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item == null ? 'Lot nou formula' : 'Editeaza lotul',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w900,
                      color: palette.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 16),
                  _FormulaInput(
                    controller: brandController,
                    label: 'Brand',
                  ),
                  const SizedBox(height: 12),
                  _FormulaInput(
                    controller: variantController,
                    label: 'Varianta',
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: _FormulaInput(
                          controller: packageCountController,
                          label: 'Cutii',
                          keyboardType: TextInputType.number,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _FormulaInput(
                          controller: packageGramsController,
                          label: 'Grame/cutie',
                          keyboardType: TextInputType.number,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: _FormulaInput(
                          controller: doseController,
                          label: 'Portie ml',
                          keyboardType: TextInputType.number,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _FormulaInput(
                          controller: stockController,
                          label: 'Portii ramase',
                          keyboardType: TextInputType.number,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  _FormulaInput(
                    controller: avgController,
                    label: 'Consum zilnic',
                    keyboardType: TextInputType.number,
                  ),
                  const SizedBox(height: 12),
                  _FormulaInput(
                    controller: notesController,
                    label: 'Note',
                    maxLines: 3,
                  ),
                  const SizedBox(height: 20),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: () async {
                        final brand = brandController.text.trim();
                        if (brand.isEmpty) {
                          return;
                        }

                        final variant = variantController.text.trim();
                        final numberOfPackages =
                            int.tryParse(packageCountController.text.trim());
                        final packageGrams =
                            int.tryParse(packageGramsController.text.trim());
                        final doseMl = int.tryParse(doseController.text.trim());
                        final stockCount =
                            int.tryParse(stockController.text.trim());
                        final avgDailyUsage =
                            int.tryParse(avgController.text.trim());

                        if (doseMl == null ||
                            stockCount == null ||
                            avgDailyUsage == null) {
                          return;
                        }

                        if (item == null) {
                          await controller.addFormulaLot(
                            brand: brand,
                            variant: variant.isEmpty ? null : variant,
                            numberOfPackages: numberOfPackages,
                            packageGrams: packageGrams,
                            doseMl: doseMl,
                            stockCount: stockCount,
                            avgDailyUsage: avgDailyUsage,
                            notes: notesController.text.trim(),
                            usedBy: controller.activeChild == null
                                ? const []
                                : [controller.activeChild!.id],
                          );
                        } else {
                          await controller.updateFormulaLot(
                            id: item.id,
                            brand: brand,
                            variant: variant.isEmpty ? null : variant,
                            numberOfPackages: numberOfPackages,
                            packageGrams: packageGrams,
                            doseMl: doseMl,
                            stockCount: stockCount,
                            avgDailyUsage: avgDailyUsage,
                            notes: notesController.text.trim(),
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
          ),
        );
      },
    );

    brandController.dispose();
    variantController.dispose();
    packageCountController.dispose();
    packageGramsController.dispose();
    doseController.dispose();
    stockController.dispose();
    avgController.dispose();
    notesController.dispose();

    if (saved == true && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Lotul a fost salvat.')),
      );
    }
  }
}

class _FormulaHeroCard extends StatelessWidget {
  const _FormulaHeroCard({
    required this.childName,
    required this.totalPortions,
    required this.avgDailyUsage,
    required this.daysLeft,
  });

  final String childName;
  final int totalPortions;
  final int avgDailyUsage;
  final int? daysLeft;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: LinearGradient(colors: [palette.warningSoft, Colors.white]),
        border: Border.all(color: palette.warningBorder),
      ),
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            childName,
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w800,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            '$totalPortions portii disponibile',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            daysLeft == null
                ? 'Consum zilnic insuficient pentru estimare'
                : '$avgDailyUsage portii/zi • aprox. $daysLeft zile ramase',
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w700,
              color: palette.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

class _FormulaCard extends StatelessWidget {
  const _FormulaCard({
    required this.item,
    required this.isAssignedToActiveChild,
    required this.avgDailyUsage,
    required this.onRestock,
    required this.onConsume,
    required this.onEdit,
    required this.onDelete,
    this.onAssign,
  });

  final FormulaLot item;
  final bool isAssignedToActiveChild;
  final int avgDailyUsage;
  final VoidCallback onRestock;
  final VoidCallback onConsume;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  final VoidCallback? onAssign;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final daysLeft =
        avgDailyUsage <= 0 ? null : (item.stockCount / avgDailyUsage).ceil();
    final isCritical = daysLeft != null && daysLeft <= 3;

    return Container(
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(
          color: isCritical ? palette.danger : palette.surfaceBorder,
        ),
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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.variant == null || item.variant!.isEmpty
                          ? item.brand
                          : '${item.brand} ${item.variant}',
                      style: TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${item.packageGrams ?? '—'} g/cutie • ${item.doseMl} ml/portie',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              if (isAssignedToActiveChild)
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
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              _StatPill(
                label: 'Portii',
                value: '${item.stockCount}',
              ),
              _StatPill(
                label: 'Consum/zi',
                value: '$avgDailyUsage',
              ),
              _StatPill(
                label: 'Zile',
                value: daysLeft?.toString() ?? '—',
                isAlert: isCritical,
              ),
            ],
          ),
          if ((item.notes ?? '').isNotEmpty) ...[
            const SizedBox(height: 12),
            Text(
              item.notes!,
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: palette.textSecondary,
              ),
            ),
          ],
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              FilledButton.tonalIcon(
                onPressed: onRestock,
                icon: const Icon(Icons.add_box_rounded),
                label: const Text('Add box'),
              ),
              FilledButton.tonalIcon(
                onPressed: onConsume,
                icon: const Icon(Icons.remove_circle_outline_rounded),
                label: const Text('Consuma'),
              ),
              if (onAssign != null)
                OutlinedButton.icon(
                  onPressed: onAssign,
                  icon: const Icon(Icons.child_care_rounded),
                  label: Text(
                    isAssignedToActiveChild ? 'Reasigneaza' : 'Asigneaza',
                  ),
                ),
              OutlinedButton.icon(
                onPressed: onEdit,
                icon: const Icon(Icons.edit_rounded),
                label: const Text('Edit'),
              ),
              TextButton.icon(
                onPressed: onDelete,
                icon: const Icon(Icons.delete_outline_rounded),
                label: const Text('Sterge'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _StatPill extends StatelessWidget {
  const _StatPill({
    required this.label,
    required this.value,
    this.isAlert = false,
  });

  final String label;
  final String value;
  final bool isAlert;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final bg = isAlert ? palette.dangerSoft : palette.primarySoft;
    final fg = isAlert ? palette.danger : palette.primary;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w800,
              color: fg,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            value,
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w900,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }
}

class _FormulaInput extends StatelessWidget {
  const _FormulaInput({
    required this.controller,
    required this.label,
    this.keyboardType,
    this.maxLines = 1,
  });

  final TextEditingController controller;
  final String label;
  final TextInputType? keyboardType;
  final int maxLines;

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      keyboardType: keyboardType,
      maxLines: maxLines,
      decoration: InputDecoration(
        labelText: label,
        border: const OutlineInputBorder(),
      ),
    );
  }
}
