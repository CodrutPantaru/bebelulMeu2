import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:bebelul_meu_mobile/features/medicines/domain/models/medicine.dart';
import 'package:flutter/material.dart';

class MedicinesPage extends StatelessWidget {
  const MedicinesPage({super.key});

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final medicines = [...controller.medicines]..sort((left, right) {
        final leftDays = left.daysUntilExpiry(DateTime.now()) ?? 9999;
        final rightDays = right.daysUntilExpiry(DateTime.now()) ?? 9999;
        return leftDays.compareTo(rightDays);
      });

    return FeaturePageScaffold(
      title: 'Medicamente',
      subtitle: 'Inventar, expirare dupa deschidere si legatura cu tratamente.',
      contentPadding: const EdgeInsets.fromLTRB(20, 18, 20, 100),
      showFooter: true,
      footerActionLabel: 'Adauga',
      footerActionIcon: Icons.add_rounded,
      onFooterAction: () => _showMedicineEditor(context),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _MedicineSummary(medicines: medicines),
          const SizedBox(height: 18),
          if (medicines.isEmpty)
            const _EmptyMedicines()
          else
            for (final medicine in medicines) ...[
              _MedicineCard(
                medicine: medicine,
                treatmentCount: controller.treatments
                    .where((item) =>
                        item.medicineName.toLowerCase() ==
                        medicine.name.toLowerCase())
                    .length,
                onConsume: () => _changeQuantity(context, medicine, -1),
                onRestock: () => _changeQuantity(context, medicine, 1),
                onEdit: () => _showMedicineEditor(context, medicine: medicine),
                onDelete: () => controller.deleteMedicine(medicine.id),
              ),
              const SizedBox(height: 12),
            ],
        ],
      ),
    );
  }

  Future<void> _changeQuantity(
    BuildContext context,
    Medicine medicine,
    double sign,
  ) async {
    final amountController = TextEditingController(text: '1');
    final controller = AppScope.of(context);
    final amount = await showDialog<double>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(sign > 0 ? 'Adauga cantitate' : 'Scade cantitate'),
        content: TextField(
          controller: amountController,
          keyboardType: TextInputType.number,
          decoration: InputDecoration(
            labelText: medicine.unit.label,
            border: const OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: const Text('Anuleaza'),
          ),
          FilledButton(
            onPressed: () {
              Navigator.of(dialogContext)
                  .pop(double.tryParse(amountController.text.trim()));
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
    await controller.updateMedicineQuantity(medicine.id, sign * amount);
  }

  Future<void> _showMedicineEditor(
    BuildContext context, {
    Medicine? medicine,
  }) async {
    final controller = AppScope.of(context);
    final nameController = TextEditingController(text: medicine?.name ?? '');
    final producerController =
        TextEditingController(text: medicine?.producer ?? '');
    final quantityController =
        TextEditingController(text: medicine?.quantity.toString() ?? '100');
    final initialController = TextEditingController(
      text: medicine?.initialQuantity.toString() ?? '100',
    );
    final shelfLifeController =
        TextEditingController(text: medicine?.shelfLifeDays.toString() ?? '30');
    final notesController = TextEditingController(text: medicine?.notes ?? '');
    var selectedUnit = medicine?.unit ?? MedicineUnit.ml;
    var selectedStatus = medicine?.status ?? MedicineStatus.active;
    var isOpened = medicine?.openedAt != null;
    var openedAt = medicine?.openedAt ?? DateTime.now();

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
                        medicine == null
                            ? 'Medicament nou'
                            : 'Editeaza medicamentul',
                        style: TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          color: palette.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 16),
                      _MedicineInput(controller: nameController, label: 'Nume'),
                      const SizedBox(height: 12),
                      _MedicineInput(
                        controller: producerController,
                        label: 'Producator',
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: _MedicineInput(
                              controller: quantityController,
                              label: 'Cantitate',
                              keyboardType: TextInputType.number,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: _MedicineInput(
                              controller: initialController,
                              label: 'Initial',
                              keyboardType: TextInputType.number,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      DropdownButtonFormField<MedicineUnit>(
                        initialValue: selectedUnit,
                        decoration: const InputDecoration(
                          labelText: 'Unitate',
                          border: OutlineInputBorder(),
                        ),
                        items: [
                          for (final unit in MedicineUnit.values)
                            DropdownMenuItem(
                              value: unit,
                              child: Text(unit.label),
                            ),
                        ],
                        onChanged: (value) {
                          if (value != null) {
                            setSheetState(() => selectedUnit = value);
                          }
                        },
                      ),
                      const SizedBox(height: 12),
                      SwitchListTile.adaptive(
                        value: isOpened,
                        contentPadding: EdgeInsets.zero,
                        title: const Text('Medicament deschis'),
                        onChanged: (value) =>
                            setSheetState(() => isOpened = value),
                      ),
                      if (isOpened) ...[
                        OutlinedButton.icon(
                          onPressed: () async {
                            final picked = await showDatePicker(
                              context: context,
                              firstDate: DateTime(2020),
                              lastDate: DateTime.now(),
                              initialDate: openedAt,
                            );
                            if (picked != null) {
                              setSheetState(() => openedAt = picked);
                            }
                          },
                          icon: const Icon(Icons.event_rounded),
                          label: Text(_formatDate(openedAt)),
                        ),
                        const SizedBox(height: 12),
                      ],
                      _MedicineInput(
                        controller: shelfLifeController,
                        label: 'Valabil zile dupa deschidere',
                        keyboardType: TextInputType.number,
                      ),
                      if (medicine != null) ...[
                        const SizedBox(height: 12),
                        DropdownButtonFormField<MedicineStatus>(
                          initialValue: selectedStatus,
                          decoration: const InputDecoration(
                            labelText: 'Status',
                            border: OutlineInputBorder(),
                          ),
                          items: [
                            for (final status in MedicineStatus.values)
                              DropdownMenuItem(
                                value: status,
                                child: Text(status.name),
                              ),
                          ],
                          onChanged: (value) {
                            if (value != null) {
                              setSheetState(() => selectedStatus = value);
                            }
                          },
                        ),
                      ],
                      const SizedBox(height: 12),
                      _MedicineInput(
                        controller: notesController,
                        label: 'Note',
                        maxLines: 3,
                      ),
                      const SizedBox(height: 18),
                      SizedBox(
                        width: double.infinity,
                        child: FilledButton(
                          onPressed: () async {
                            final name = nameController.text.trim();
                            final quantity =
                                double.tryParse(quantityController.text.trim());
                            final initial = double.tryParse(
                              initialController.text.trim(),
                            );
                            final shelfLife = int.tryParse(
                              shelfLifeController.text.trim(),
                            );
                            if (name.isEmpty ||
                                quantity == null ||
                                initial == null ||
                                shelfLife == null) {
                              return;
                            }

                            if (medicine == null) {
                              await controller.addMedicine(
                                name: name,
                                quantity: quantity,
                                unit: selectedUnit,
                                shelfLifeDays: shelfLife,
                                producer: producerController.text,
                                openedAt: isOpened ? openedAt : null,
                                notes: notesController.text,
                              );
                            } else {
                              await controller.updateMedicine(
                                id: medicine.id,
                                name: name,
                                quantity: quantity,
                                initialQuantity: initial,
                                unit: selectedUnit,
                                shelfLifeDays: shelfLife,
                                status: selectedStatus,
                                producer: producerController.text,
                                openedAt: isOpened ? openedAt : null,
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

    nameController.dispose();
    producerController.dispose();
    quantityController.dispose();
    initialController.dispose();
    shelfLifeController.dispose();
    notesController.dispose();

    if (saved == true && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Medicamentul a fost salvat.')),
      );
    }
  }
}

class _MedicineSummary extends StatelessWidget {
  const _MedicineSummary({required this.medicines});

  final List<Medicine> medicines;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final expiring = medicines.where((item) {
      final days = item.daysUntilExpiry(now);
      return days != null && days <= 7;
    }).length;
    final lowStock = medicines.where((item) => item.isLowStock()).length;
    final palette = context.dashboardPalette;

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(26),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Row(
        children: [
          _SummaryStat(label: 'Total', value: '${medicines.length}'),
          _SummaryStat(label: 'Expira', value: '$expiring'),
          _SummaryStat(label: 'Stoc mic', value: '$lowStock'),
        ],
      ),
    );
  }
}

class _MedicineCard extends StatelessWidget {
  const _MedicineCard({
    required this.medicine,
    required this.treatmentCount,
    required this.onConsume,
    required this.onRestock,
    required this.onEdit,
    required this.onDelete,
  });

  final Medicine medicine;
  final int treatmentCount;
  final VoidCallback onConsume;
  final VoidCallback onRestock;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final days = medicine.daysUntilExpiry(DateTime.now());
    final isAlert =
        medicine.status != MedicineStatus.active || (days != null && days <= 7);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(24),
        border:
            Border.all(color: isAlert ? palette.danger : palette.surfaceBorder),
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
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: isAlert ? palette.dangerSoft : palette.primarySoft,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Icon(
                  Icons.medication_liquid_rounded,
                  color: isAlert ? palette.danger : palette.primary,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      medicine.name,
                      style: TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
                    ),
                    Text(
                      '${_formatNumber(medicine.quantity)} ${medicine.unit.label} ramase',
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              _StatusPill(medicine: medicine),
            ],
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              _InfoPill(
                label: days == null
                    ? 'nedeschis'
                    : days < 0
                        ? 'expirat'
                        : '$days zile',
              ),
              _InfoPill(label: '$treatmentCount tratamente'),
              if ((medicine.producer ?? '').isNotEmpty)
                _InfoPill(label: medicine.producer!),
            ],
          ),
          if ((medicine.notes ?? '').isNotEmpty) ...[
            const SizedBox(height: 10),
            Text(
              medicine.notes!,
              style: TextStyle(
                fontWeight: FontWeight.w600,
                color: palette.textSecondary,
              ),
            ),
          ],
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            children: [
              FilledButton.tonalIcon(
                onPressed: onRestock,
                icon: const Icon(Icons.add_rounded),
                label: const Text('Adauga'),
              ),
              FilledButton.tonalIcon(
                onPressed: onConsume,
                icon: const Icon(Icons.remove_rounded),
                label: const Text('Consuma'),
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

class _StatusPill extends StatelessWidget {
  const _StatusPill({required this.medicine});

  final Medicine medicine;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final label = medicine.status == MedicineStatus.active
        ? 'activ'
        : medicine.status.name;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
      decoration: BoxDecoration(
        color: medicine.status == MedicineStatus.active
            ? palette.successSoft
            : palette.dangerSoft,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w900,
          color: medicine.status == MedicineStatus.active
              ? palette.success
              : palette.danger,
        ),
      ),
    );
  }
}

class _SummaryStat extends StatelessWidget {
  const _SummaryStat({
    required this.label,
    required this.value,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Expanded(
      child: Column(
        children: [
          Text(
            value,
            style: TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w800,
              color: palette.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

class _InfoPill extends StatelessWidget {
  const _InfoPill({required this.label});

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

class _EmptyMedicines extends StatelessWidget {
  const _EmptyMedicines();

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
        'Nu ai medicamente salvate in inventar.',
        textAlign: TextAlign.center,
        style: TextStyle(
          fontWeight: FontWeight.w700,
          color: palette.textSecondary,
        ),
      ),
    );
  }
}

class _MedicineInput extends StatelessWidget {
  const _MedicineInput({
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

String _formatDate(DateTime value) {
  return '${value.day.toString().padLeft(2, '0')}/${value.month.toString().padLeft(2, '0')}/${value.year}';
}

String _formatNumber(double value) {
  if (value == value.roundToDouble()) {
    return value.toStringAsFixed(0);
  }
  return value.toStringAsFixed(1);
}
