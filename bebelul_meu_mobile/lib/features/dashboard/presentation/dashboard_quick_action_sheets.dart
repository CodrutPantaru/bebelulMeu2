import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/domain/models/dashboard_activity.dart';
import 'package:bebelul_meu_mobile/features/treatments/domain/models/treatment.dart';
import 'package:flutter/material.dart';

class QuickFeedingSheet extends StatefulWidget {
  const QuickFeedingSheet({
    super.key,
    required this.childName,
    required this.onSubmit,
  });

  final String childName;
  final Future<void> Function({
    required FeedingType type,
    int? volumeMl,
    String? notes,
  }) onSubmit;

  @override
  State<QuickFeedingSheet> createState() => _QuickFeedingSheetState();
}

class _QuickFeedingSheetState extends State<QuickFeedingSheet> {
  FeedingType _selectedType = FeedingType.breastmilk;
  final TextEditingController _volumeController = TextEditingController();
  final TextEditingController _notesController = TextEditingController();
  bool _saving = false;
  String? _errorText;

  @override
  void dispose() {
    _volumeController.dispose();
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
                title: 'Hranire rapida',
                subtitle: 'Copil selectat: ${widget.childName}',
              ),
              const SizedBox(height: 16),
              const _SheetFieldLabel(label: 'Tip hranire'),
              const SizedBox(height: 8),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: FeedingType.values.map((type) {
                  return _QuickChoiceChip<FeedingType>(
                    value: type,
                    groupValue: _selectedType,
                    label: _feedingLabel(type),
                    onSelected: (value) =>
                        setState(() => _selectedType = value),
                  );
                }).toList(growable: false),
              ),
              const SizedBox(height: 16),
              const _SheetFieldLabel(label: 'Volum (ml)'),
              const SizedBox(height: 8),
              TextField(
                controller: _volumeController,
                keyboardType: TextInputType.number,
                decoration: _inputDecoration(
                  context,
                  hintText: 'Optional, ex: 180',
                  errorText: _errorText,
                ),
              ),
              const SizedBox(height: 16),
              const _SheetFieldLabel(label: 'Note'),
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
                label: 'Salveaza hranirea',
                saving: _saving,
                onPressed: _submit,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _submit() async {
    final rawVolume = _volumeController.text.trim();
    final volume = rawVolume.isEmpty ? null : int.tryParse(rawVolume);
    if (rawVolume.isNotEmpty && (volume == null || volume <= 0)) {
      setState(() => _errorText = 'Volumul trebuie sa fie un numar pozitiv.');
      return;
    }

    setState(() {
      _saving = true;
      _errorText = null;
    });

    await widget.onSubmit(
      type: _selectedType,
      volumeMl: volume,
      notes: _notesController.text,
    );

    if (mounted) {
      Navigator.of(context).pop(true);
    }
  }

  String _feedingLabel(FeedingType type) {
    return switch (type) {
      FeedingType.breastmilk => 'Lapte matern',
      FeedingType.pumped => 'Lapte muls',
      FeedingType.formula => 'Formula',
    };
  }
}

class QuickDiaperSheet extends StatefulWidget {
  const QuickDiaperSheet({
    super.key,
    required this.childName,
    required this.onSubmit,
  });

  final String childName;
  final Future<void> Function({
    required DiaperChangeType type,
    String? notes,
  }) onSubmit;

  @override
  State<QuickDiaperSheet> createState() => _QuickDiaperSheetState();
}

class _QuickDiaperSheetState extends State<QuickDiaperSheet> {
  DiaperChangeType _selectedType = DiaperChangeType.wet;
  final TextEditingController _notesController = TextEditingController();
  bool _saving = false;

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
                title: 'Scutec rapid',
                subtitle: 'Copil selectat: ${widget.childName}',
              ),
              const SizedBox(height: 16),
              const _SheetFieldLabel(label: 'Tip schimbare'),
              const SizedBox(height: 8),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: DiaperChangeType.values.map((type) {
                  return _QuickChoiceChip<DiaperChangeType>(
                    value: type,
                    groupValue: _selectedType,
                    label: _diaperLabel(type),
                    onSelected: (value) =>
                        setState(() => _selectedType = value),
                  );
                }).toList(growable: false),
              ),
              const SizedBox(height: 16),
              const _SheetFieldLabel(label: 'Note'),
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
                label: 'Salveaza schimbarea',
                saving: _saving,
                onPressed: _submit,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _submit() async {
    setState(() => _saving = true);
    await widget.onSubmit(
      type: _selectedType,
      notes: _notesController.text,
    );

    if (mounted) {
      Navigator.of(context).pop(true);
    }
  }

  String _diaperLabel(DiaperChangeType type) {
    return switch (type) {
      DiaperChangeType.wet => 'Umed',
      DiaperChangeType.poop => 'Murdar',
      DiaperChangeType.dry => 'Uscat',
    };
  }
}

class QuickDoseSheet extends StatefulWidget {
  const QuickDoseSheet({
    super.key,
    required this.childName,
    required this.treatment,
    required this.nextDoseLabel,
    required this.onSubmit,
  });

  final String childName;
  final Treatment treatment;
  final String nextDoseLabel;
  final Future<void> Function(String? notes) onSubmit;

  @override
  State<QuickDoseSheet> createState() => _QuickDoseSheetState();
}

class _QuickDoseSheetState extends State<QuickDoseSheet> {
  final TextEditingController _notesController = TextEditingController();
  bool _saving = false;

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
                title: 'Administreaza doza',
                subtitle: 'Copil selectat: ${widget.childName}',
              ),
              const SizedBox(height: 16),
              _DoseInfoCard(
                treatment: widget.treatment,
                nextDoseLabel: widget.nextDoseLabel,
              ),
              const SizedBox(height: 16),
              const _SheetFieldLabel(label: 'Note'),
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
                label: 'Confirma doza',
                saving: _saving,
                onPressed: _submit,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _submit() async {
    setState(() => _saving = true);
    await widget.onSubmit(
        _notesController.text.trim().isEmpty ? null : _notesController.text);
    if (mounted) {
      Navigator.of(context).pop(true);
    }
  }
}

class _DoseInfoCard extends StatelessWidget {
  const _DoseInfoCard({
    required this.treatment,
    required this.nextDoseLabel,
  });

  final Treatment treatment;
  final String nextDoseLabel;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: palette.tertiarySoft,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: palette.tertiary),
      ),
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
          const SizedBox(height: 8),
          Text(
            'Doza: ${treatment.dosage}${treatment.medicineUnit == null ? '' : ' ${treatment.medicineUnit}'}',
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w700,
              color: palette.textSecondary,
            ),
          ),
          if ((treatment.condition ?? '').isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(
              'Pentru: ${treatment.condition}',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w700,
                color: palette.textSecondary,
              ),
            ),
          ],
          const SizedBox(height: 8),
          Text(
            'Urmatoarea doza: $nextDoseLabel',
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w800,
              color: palette.tertiary,
            ),
          ),
        ],
      ),
    );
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

class _SheetFieldLabel extends StatelessWidget {
  const _SheetFieldLabel({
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

class _QuickChoiceChip<T> extends StatelessWidget {
  const _QuickChoiceChip({
    required this.value,
    required this.groupValue,
    required this.label,
    required this.onSelected,
  });

  final T value;
  final T groupValue;
  final String label;
  final ValueChanged<T> onSelected;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final selected = value == groupValue;

    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: () => onSelected(value),
      child: Ink(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color:
              selected ? palette.primarySoft : palette.backgroundGradient.first,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: selected ? palette.primary : palette.surfaceBorder,
          ),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontWeight: FontWeight.w800,
            color: selected ? palette.primary : palette.textPrimary,
          ),
        ),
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
