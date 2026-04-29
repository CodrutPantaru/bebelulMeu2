import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:bebelul_meu_mobile/features/diaper_stock/domain/models/diaper_stock_item.dart';
import 'package:flutter/material.dart';

class DiaperStockPage extends StatelessWidget {
  const DiaperStockPage({super.key});

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final activeChild = controller.activeChild;
    final items = activeChild == null
        ? controller.diaperStock
        : controller.diaperStockForChild(activeChild.id);
    final total = items.fold<int>(0, (sum, item) => sum + item.stockCount);
    final critical = items
        .where((item) => item.status() == DiaperStockStatus.critical)
        .length;

    return FeaturePageScaffold(
      title: 'Stoc scutece',
      subtitle: 'Inventar, marimi, consum estimat si asignare pe copil.',
      contentPadding: const EdgeInsets.fromLTRB(20, 18, 20, 100),
      showFooter: true,
      footerActionLabel: 'Adauga',
      footerActionIcon: Icons.add_rounded,
      onFooterAction: () => _showDiaperEditor(context),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _StockHero(
            childName: activeChild?.name ?? 'Toate stocurile',
            total: total,
            critical: critical,
          ),
          const SizedBox(height: 18),
          if (items.isEmpty)
            const _EmptyStock()
          else
            for (final item in items) ...[
              _DiaperStockCard(
                item: item,
                onAdd: () => controller.changeDiaperStockCount(item.id, 1),
                onConsume: () => controller.changeDiaperStockCount(item.id, -1),
                onAssign: activeChild == null
                    ? null
                    : () => controller.assignDiaperStockToChild(
                          itemId: item.id,
                          childId: activeChild.id,
                        ),
                onEdit: () => _showDiaperEditor(context, item: item),
                onDelete: () => controller.deleteDiaperStock(item.id),
              ),
              const SizedBox(height: 12),
            ],
        ],
      ),
    );
  }

  Future<void> _showDiaperEditor(
    BuildContext context, {
    DiaperStockItem? item,
  }) async {
    final controller = AppScope.of(context);
    final brandController =
        TextEditingController(text: item?.brand ?? 'Pampers');
    final customBrandController =
        TextEditingController(text: item?.customBrand ?? '');
    final stockController =
        TextEditingController(text: item?.stockCount.toString() ?? '40');
    final initialController =
        TextEditingController(text: item?.initialStock.toString() ?? '40');
    final dailyController =
        TextEditingController(text: item?.avgDailyUsage.toString() ?? '6');
    final priceController =
        TextEditingController(text: item?.price?.toString() ?? '');
    final notesController = TextEditingController(text: item?.notes ?? '');
    var size = item?.size ?? DiaperSize.medium;

    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) {
        final palette = sheetContext.dashboardPalette;
        return StatefulBuilder(
          builder: (context, setSheetState) {
            return Padding(
              padding: EdgeInsets.only(
                left: 16,
                right: 16,
                top: 16,
                bottom: MediaQuery.of(context).viewInsets.bottom + 16,
              ),
              child: Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: palette.surface,
                  borderRadius: BorderRadius.circular(28),
                  border: Border.all(color: palette.surfaceBorder),
                ),
                child: SingleChildScrollView(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item == null ? 'Stoc nou' : 'Editeaza stoc',
                        style: TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          color: palette.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 16),
                      _DiaperInput(controller: brandController, label: 'Brand'),
                      const SizedBox(height: 12),
                      DropdownButtonFormField<DiaperSize>(
                        initialValue: size,
                        decoration: const InputDecoration(
                          labelText: 'Marime',
                          border: OutlineInputBorder(),
                        ),
                        items: [
                          for (final value in DiaperSize.values)
                            DropdownMenuItem(
                              value: value,
                              child: Text(value.label),
                            ),
                        ],
                        onChanged: (value) {
                          if (value != null) {
                            setSheetState(() => size = value);
                          }
                        },
                      ),
                      const SizedBox(height: 12),
                      _DiaperInput(
                        controller: customBrandController,
                        label: 'Brand custom optional',
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: _DiaperInput(
                              controller: stockController,
                              label: 'Stoc curent',
                              keyboardType: TextInputType.number,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: _DiaperInput(
                              controller: initialController,
                              label: 'Stoc initial',
                              keyboardType: TextInputType.number,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: _DiaperInput(
                              controller: dailyController,
                              label: 'Consum/zi',
                              keyboardType: TextInputType.number,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: _DiaperInput(
                              controller: priceController,
                              label: 'Pret optional',
                              keyboardType: TextInputType.number,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      _DiaperInput(
                        controller: notesController,
                        label: 'Note',
                        maxLines: 3,
                      ),
                      const SizedBox(height: 18),
                      SizedBox(
                        width: double.infinity,
                        child: FilledButton(
                          onPressed: () async {
                            final stock =
                                int.tryParse(stockController.text.trim());
                            final initial =
                                int.tryParse(initialController.text.trim());
                            final daily =
                                double.tryParse(dailyController.text.trim());
                            final price =
                                double.tryParse(priceController.text.trim());
                            if (stock == null ||
                                initial == null ||
                                daily == null) {
                              return;
                            }

                            if (item == null) {
                              await controller.addDiaperStock(
                                brand: brandController.text,
                                customBrand: customBrandController.text,
                                size: size,
                                stockCount: stock,
                                avgDailyUsage: daily,
                                price: price,
                                notes: notesController.text,
                                usedBy: controller.activeChild == null
                                    ? const []
                                    : [controller.activeChild!.id],
                              );
                            } else {
                              await controller.updateDiaperStock(
                                id: item.id,
                                brand: brandController.text,
                                customBrand: customBrandController.text,
                                size: size,
                                stockCount: stock,
                                initialStock: initial,
                                avgDailyUsage: daily,
                                price: price,
                                notes: notesController.text,
                              );
                            }

                            if (context.mounted) {
                              Navigator.of(context).pop(true);
                            }
                          },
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
      },
    );

    brandController.dispose();
    customBrandController.dispose();
    stockController.dispose();
    initialController.dispose();
    dailyController.dispose();
    priceController.dispose();
    notesController.dispose();

    if (saved == true && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Stocul a fost salvat.')),
      );
    }
  }
}

class _StockHero extends StatelessWidget {
  const _StockHero({
    required this.childName,
    required this.total,
    required this.critical,
  });

  final String childName;
  final int total;
  final int critical;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(28),
        gradient:
            LinearGradient(colors: [palette.successSoft, palette.surface]),
        border: Border.all(color: palette.successBorder),
      ),
      child: Row(
        children: [
          Icon(Icons.baby_changing_station_rounded, color: palette.success),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  childName,
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    color: palette.textSecondary,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  '$total scutece disponibile',
                  style: TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
              ],
            ),
          ),
          _Badge(label: '$critical low'),
        ],
      ),
    );
  }
}

class _DiaperStockCard extends StatelessWidget {
  const _DiaperStockCard({
    required this.item,
    required this.onAdd,
    required this.onConsume,
    required this.onEdit,
    required this.onDelete,
    this.onAssign,
  });

  final DiaperStockItem item;
  final VoidCallback onAdd;
  final VoidCallback onConsume;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  final VoidCallback? onAssign;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final status = item.status();
    final isAlert = status != DiaperStockStatus.ok;
    final daysLeft = item.daysLeft();

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
            color: isAlert ? palette.warning : palette.surfaceBorder),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.45),
            blurRadius: 14,
            offset: const Offset(0, 7),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 52,
                height: 52,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: isAlert ? palette.warningSoft : palette.successSoft,
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Text(
                  item.size.label,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w900,
                    color: isAlert ? palette.warning : palette.success,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.displayBrand,
                      style: TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
                    ),
                    Text(
                      '${item.stockCount} bucati - ${daysLeft ?? '-'} zile ramase',
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              _Badge(label: status.name),
            ],
          ),
          if ((item.notes ?? '').isNotEmpty) ...[
            const SizedBox(height: 10),
            Text(
              item.notes!,
              style: TextStyle(
                fontWeight: FontWeight.w600,
                color: palette.textSecondary,
              ),
            ),
          ],
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              FilledButton.tonalIcon(
                onPressed: onAdd,
                icon: const Icon(Icons.add_rounded),
                label: const Text('+1'),
              ),
              FilledButton.tonalIcon(
                onPressed: onConsume,
                icon: const Icon(Icons.remove_rounded),
                label: const Text('-1'),
              ),
              if (onAssign != null)
                OutlinedButton.icon(
                  onPressed: onAssign,
                  icon: const Icon(Icons.child_care_rounded),
                  label: const Text('Asigneaza'),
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

class _Badge extends StatelessWidget {
  const _Badge({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      decoration: BoxDecoration(
        color: palette.primarySoft,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w900,
          color: palette.primary,
        ),
      ),
    );
  }
}

class _EmptyStock extends StatelessWidget {
  const _EmptyStock();

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Text(
        'Nu ai stocuri de scutece salvate.',
        textAlign: TextAlign.center,
        style: TextStyle(
          fontWeight: FontWeight.w700,
          color: palette.textSecondary,
        ),
      ),
    );
  }
}

class _DiaperInput extends StatelessWidget {
  const _DiaperInput({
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
