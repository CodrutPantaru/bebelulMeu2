import 'dart:async';

import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/domain/models/dashboard_activity.dart';
import 'package:bebelul_meu_mobile/features/diaper_stock/domain/models/diaper_stock_item.dart';
import 'package:bebelul_meu_mobile/features/formula/domain/models/formula_lot.dart';
import 'package:bebelul_meu_mobile/features/medicines/domain/models/medicine.dart';
import 'package:bebelul_meu_mobile/features/treatments/domain/models/treatment.dart';
import 'package:flutter/material.dart';

class QuickFeedingSheet extends StatefulWidget {
  const QuickFeedingSheet({
    super.key,
    required this.childId,
    required this.childName,
    required this.formulaLots,
    required this.activeFormulaLot,
    required this.leftBreastFlowRate,
    required this.rightBreastFlowRate,
    required this.onAssignFormulaLot,
    required this.onSubmit,
  });

  final String childId;
  final String childName;
  final List<FormulaLot> formulaLots;
  final FormulaLot? activeFormulaLot;
  final int leftBreastFlowRate;
  final int rightBreastFlowRate;
  final Future<void> Function(String formulaLotId) onAssignFormulaLot;
  final Future<void> Function({
    required FeedingType type,
    int? volumeMl,
    int? preparedVolumeMl,
    int? preparedPortions,
    String? formulaLotId,
    required bool consumeFromStock,
    int? leftBreastSeconds,
    int? rightBreastSeconds,
    String? notes,
  }) onSubmit;

  @override
  State<QuickFeedingSheet> createState() => _QuickFeedingSheetState();
}

class _QuickFeedingSheetState extends State<QuickFeedingSheet> {
  FeedingType _selectedType = FeedingType.breastmilk;
  final TextEditingController _pumpedVolumeController =
      TextEditingController(text: '90');
  final TextEditingController _formulaConsumedController =
      TextEditingController(text: '30');
  final TextEditingController _notesController = TextEditingController();
  Timer? _timer;
  DateTime? _timerStartedAt;
  _BreastSide _currentSide = _BreastSide.left;
  int _leftSeconds = 0;
  int _rightSeconds = 0;
  int _formulaPortions = 1;
  String? _selectedFormulaLotId;
  bool _consumeFromStock = true;
  bool _saving = false;
  String? _errorText;

  bool get _timerActive => _timerStartedAt != null;

  int get _activeElapsedSeconds {
    final startedAt = _timerStartedAt;
    if (startedAt == null) {
      return 0;
    }
    return DateTime.now().difference(startedAt).inSeconds;
  }

  int get _leftTotalSeconds =>
      _leftSeconds +
      (_timerActive && _currentSide == _BreastSide.left
          ? _activeElapsedSeconds
          : 0);

  int get _rightTotalSeconds =>
      _rightSeconds +
      (_timerActive && _currentSide == _BreastSide.right
          ? _activeElapsedSeconds
          : 0);

  int get _estimatedBreastVolume {
    final leftVolume =
        (_leftTotalSeconds / 60 * widget.leftBreastFlowRate).round();
    final rightVolume =
        (_rightTotalSeconds / 60 * widget.rightBreastFlowRate).round();
    return leftVolume + rightVolume;
  }

  List<FormulaLot> get _availableFormulaLots {
    final lots = widget.formulaLots
        .where(
            (item) => item.stockCount > 0 || item.id == _selectedFormulaLotId)
        .toList(growable: false);
    lots.sort((left, right) {
      if (left.id == _selectedFormulaLotId) {
        return -1;
      }
      if (right.id == _selectedFormulaLotId) {
        return 1;
      }
      return right.lastRestockDate.compareTo(left.lastRestockDate);
    });
    return lots;
  }

  @override
  void initState() {
    super.initState();
    _selectedFormulaLotId = widget.activeFormulaLot?.id;
  }

  @override
  void didUpdateWidget(covariant QuickFeedingSheet oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (_selectedFormulaLotId == null && widget.activeFormulaLot != null) {
      _selectedFormulaLotId = widget.activeFormulaLot!.id;
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _pumpedVolumeController.dispose();
    _formulaConsumedController.dispose();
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
              if (_selectedType == FeedingType.breastmilk)
                _BreastfeedingTimerCard(
                  currentSide: _currentSide,
                  timerActive: _timerActive,
                  activeElapsed: _activeElapsedSeconds,
                  leftSeconds: _leftTotalSeconds,
                  rightSeconds: _rightTotalSeconds,
                  estimatedVolumeMl: _estimatedBreastVolume,
                  onSideChanged: _timerActive
                      ? null
                      : (side) => setState(() => _currentSide = side),
                  onStart: _startTimer,
                  onSwitch: _switchBreast,
                  onStop: _stopTimer,
                )
              else if (_selectedType == FeedingType.pumped) ...[
                const _SheetFieldLabel(label: 'Volum lapte muls (ml)'),
                const SizedBox(height: 8),
                TextField(
                  controller: _pumpedVolumeController,
                  keyboardType: TextInputType.number,
                  decoration: _inputDecoration(
                    context,
                    hintText: 'ex: 90',
                    errorText: _errorText,
                  ),
                ),
              ] else ...[
                _FormulaSelector(
                  portions: _formulaPortions,
                  consumedController: _formulaConsumedController,
                  consumeFromStock: _consumeFromStock,
                  lots: _availableFormulaLots,
                  selectedLotId: _selectedFormulaLotId,
                  onDecrease: () => _changeFormulaPortions(-1),
                  onIncrease: () => _changeFormulaPortions(1),
                  onConsumeChanged: (value) =>
                      setState(() => _consumeFromStock = value),
                  onLotSelected: _selectFormulaLot,
                ),
              ],
              if (_errorText != null &&
                  _selectedType == FeedingType.breastmilk) ...[
                const SizedBox(height: 10),
                Text(
                  _errorText!,
                  style: TextStyle(
                    color: palette.danger,
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ],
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

  void _startTimer() {
    if (_timerActive) {
      return;
    }
    setState(() {
      _timerStartedAt = DateTime.now();
      _errorText = null;
    });
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) {
        setState(() {});
      }
    });
  }

  void _switchBreast() {
    if (!_timerActive) {
      setState(() {
        _currentSide = _currentSide == _BreastSide.left
            ? _BreastSide.right
            : _BreastSide.left;
      });
      return;
    }
    _commitActiveElapsed();
    setState(() {
      _currentSide = _currentSide == _BreastSide.left
          ? _BreastSide.right
          : _BreastSide.left;
      _timerStartedAt = DateTime.now();
    });
  }

  void _stopTimer() {
    if (!_timerActive) {
      return;
    }
    _commitActiveElapsed();
    _timer?.cancel();
    setState(() {
      _timer = null;
      _timerStartedAt = null;
    });
  }

  void _commitActiveElapsed() {
    final elapsed = _activeElapsedSeconds;
    if (_currentSide == _BreastSide.left) {
      _leftSeconds += elapsed;
    } else {
      _rightSeconds += elapsed;
    }
  }

  void _changeFormulaPortions(int delta) {
    final next = (_formulaPortions + delta).clamp(1, 20);
    setState(() {
      _formulaPortions = next;
      _formulaConsumedController.text = '${next * 30}';
      _errorText = null;
    });
  }

  Future<void> _selectFormulaLot(String formulaLotId) async {
    await widget.onAssignFormulaLot(formulaLotId);
    if (mounted) {
      setState(() {
        _selectedFormulaLotId = formulaLotId;
        _consumeFromStock = true;
      });
    }
  }

  Future<void> _submit() async {
    if (_timerActive) {
      _stopTimer();
    }

    int? volume;
    int? preparedVolume;
    int? preparedPortions;
    String? formulaLotId;
    var consumeFromStock = false;
    int? leftSeconds;
    int? rightSeconds;
    var notes = _notesController.text.trim();

    if (_selectedType == FeedingType.breastmilk) {
      if (_leftTotalSeconds == 0 && _rightTotalSeconds == 0) {
        setState(() => _errorText = 'Porneste timerul sau adauga o durata.');
        return;
      }
      volume = _estimatedBreastVolume;
      leftSeconds = _leftTotalSeconds;
      rightSeconds = _rightTotalSeconds;
      final timerNotes =
          'San stang ${_formatDuration(leftSeconds)} | San drept ${_formatDuration(rightSeconds)}';
      notes = notes.isEmpty ? timerNotes : '$notes | $timerNotes';
    } else if (_selectedType == FeedingType.pumped) {
      final rawVolume = _pumpedVolumeController.text.trim();
      volume = int.tryParse(rawVolume);
      if (volume == null || volume <= 0) {
        setState(() => _errorText = 'Volumul trebuie sa fie un numar pozitiv.');
        return;
      }
    } else {
      volume = int.tryParse(_formulaConsumedController.text.trim());
      if (volume == null || volume < 0) {
        setState(() => _errorText = 'Volumul consumat trebuie sa fie valid.');
        return;
      }
      preparedPortions = _formulaPortions;
      preparedVolume = _formulaPortions * 30;
      formulaLotId = _selectedFormulaLotId;
      consumeFromStock = _consumeFromStock && formulaLotId != null;
    }

    setState(() {
      _saving = true;
      _errorText = null;
    });

    await widget.onSubmit(
      type: _selectedType,
      volumeMl: volume,
      preparedVolumeMl: preparedVolume,
      preparedPortions: preparedPortions,
      formulaLotId: formulaLotId,
      consumeFromStock: consumeFromStock,
      leftBreastSeconds: leftSeconds,
      rightBreastSeconds: rightSeconds,
      notes: notes,
    );

    if (mounted) {
      Navigator.of(context).pop(true);
    }
  }

  String _feedingLabel(FeedingType type) {
    return switch (type) {
      FeedingType.breastmilk => 'Alaptare',
      FeedingType.pumped => 'Lapte muls',
      FeedingType.formula => 'Formula',
    };
  }
}

enum _BreastSide { left, right }

class _BreastfeedingTimerCard extends StatelessWidget {
  const _BreastfeedingTimerCard({
    required this.currentSide,
    required this.timerActive,
    required this.activeElapsed,
    required this.leftSeconds,
    required this.rightSeconds,
    required this.estimatedVolumeMl,
    required this.onStart,
    required this.onSwitch,
    required this.onStop,
    this.onSideChanged,
  });

  final _BreastSide currentSide;
  final bool timerActive;
  final int activeElapsed;
  final int leftSeconds;
  final int rightSeconds;
  final int estimatedVolumeMl;
  final VoidCallback onStart;
  final VoidCallback onSwitch;
  final VoidCallback onStop;
  final ValueChanged<_BreastSide>? onSideChanged;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [palette.primarySoft, palette.surface],
        ),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: palette.primary.withValues(alpha: 0.25)),
      ),
      child: Column(
        children: [
          Text(
            'Timer alaptare',
            style: TextStyle(
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: _BreastSideButton(
                  label: 'Stang',
                  selected: currentSide == _BreastSide.left,
                  onTap: onSideChanged == null
                      ? null
                      : () => onSideChanged!(_BreastSide.left),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _BreastSideButton(
                  label: 'Drept',
                  selected: currentSide == _BreastSide.right,
                  onTap: onSideChanged == null
                      ? null
                      : () => onSideChanged!(_BreastSide.right),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Text(
            _formatDuration(activeElapsed),
            style: TextStyle(
              fontSize: 46,
              height: 1,
              fontWeight: FontWeight.w900,
              color: palette.primary,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            timerActive
                ? 'Ruleaza pe sanul ${currentSide == _BreastSide.left ? 'stang' : 'drept'}'
                : 'Porneste timerul si comuta sanul cand este nevoie',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: _TimerStat(
                  label: 'Stang',
                  value: _formatDuration(leftSeconds),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _TimerStat(
                  label: 'Drept',
                  value: _formatDuration(rightSeconds),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _TimerStat(
                  label: 'Estimat',
                  value: '$estimatedVolumeMl ml',
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          if (!timerActive)
            SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                onPressed: onStart,
                icon: const Icon(Icons.play_arrow_rounded),
                label: const Text('Porneste alaptarea'),
              ),
            )
          else
            Row(
              children: [
                Expanded(
                  child: FilledButton.tonalIcon(
                    onPressed: onSwitch,
                    icon: const Icon(Icons.swap_horiz_rounded),
                    label: const Text('Schimba'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: FilledButton.icon(
                    onPressed: onStop,
                    icon: const Icon(Icons.stop_rounded),
                    label: const Text('Stop'),
                  ),
                ),
              ],
            ),
        ],
      ),
    );
  }
}

class _BreastSideButton extends StatelessWidget {
  const _BreastSideButton({
    required this.label,
    required this.selected,
    this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return InkWell(
      borderRadius: BorderRadius.circular(15),
      onTap: onTap,
      child: Ink(
        padding: const EdgeInsets.symmetric(vertical: 11),
        decoration: BoxDecoration(
          color: selected ? palette.primary : palette.surface,
          borderRadius: BorderRadius.circular(15),
          border: Border.all(
            color: selected ? palette.primary : palette.surfaceBorder,
          ),
        ),
        child: Text(
          label,
          textAlign: TextAlign.center,
          style: TextStyle(
            fontWeight: FontWeight.w900,
            color: selected ? Colors.white : palette.textPrimary,
          ),
        ),
      ),
    );
  }
}

class _TimerStat extends StatelessWidget {
  const _TimerStat({
    required this.label,
    required this.value,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
      decoration: BoxDecoration(
        color: palette.surface.withValues(alpha: 0.78),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Column(
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w800,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
        ],
      ),
    );
  }
}

class _FormulaSelector extends StatelessWidget {
  const _FormulaSelector({
    required this.portions,
    required this.consumedController,
    required this.consumeFromStock,
    required this.lots,
    required this.selectedLotId,
    required this.onDecrease,
    required this.onIncrease,
    required this.onConsumeChanged,
    required this.onLotSelected,
  });

  final int portions;
  final TextEditingController consumedController;
  final bool consumeFromStock;
  final List<FormulaLot> lots;
  final String? selectedLotId;
  final VoidCallback onDecrease;
  final VoidCallback onIncrease;
  final ValueChanged<bool> onConsumeChanged;
  final ValueChanged<String> onLotSelected;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _SheetFieldLabel(label: 'Masuri preparate'),
        const SizedBox(height: 8),
        Row(
          children: [
            _RoundStepperButton(icon: Icons.remove_rounded, onTap: onDecrease),
            Expanded(
              child: Column(
                children: [
                  Text(
                    '$portions',
                    style: TextStyle(
                      fontSize: 32,
                      fontWeight: FontWeight.w900,
                      color: palette.warning,
                    ),
                  ),
                  Text(
                    '~${portions * 30} ml preparati',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: palette.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
            _RoundStepperButton(icon: Icons.add_rounded, onTap: onIncrease),
          ],
        ),
        const SizedBox(height: 14),
        const _SheetFieldLabel(label: 'Volum consumat (ml)'),
        const SizedBox(height: 8),
        TextField(
          controller: consumedController,
          keyboardType: TextInputType.number,
          decoration: _inputDecoration(
            context,
            hintText: 'ex: ${portions * 30}',
          ),
        ),
        const SizedBox(height: 14),
        _StockToggle(
          title: 'Scade din stocul de formula',
          subtitle: selectedLotId == null
              ? 'Alege un lot pentru consum automat.'
              : 'Se vor consuma $portions portii din lotul selectat.',
          value: consumeFromStock,
          onChanged: selectedLotId == null ? null : onConsumeChanged,
        ),
        const SizedBox(height: 14),
        const _SheetFieldLabel(label: 'Lot formula'),
        const SizedBox(height: 8),
        if (lots.isEmpty)
          Text(
            'Nu exista loturi de formula disponibile. Poti salva masa fara consum din stoc.',
            style: TextStyle(
              color: palette.textSecondary,
              fontWeight: FontWeight.w700,
            ),
          )
        else
          Column(
            children: [
              for (final lot in lots)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: _FormulaLotTile(
                    lot: lot,
                    selected: lot.id == selectedLotId,
                    onTap: () => onLotSelected(lot.id),
                  ),
                ),
            ],
          ),
      ],
    );
  }
}

class _FormulaLotTile extends StatelessWidget {
  const _FormulaLotTile({
    required this.lot,
    required this.selected,
    required this.onTap,
  });

  final FormulaLot lot;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final name =
        lot.variant == null ? lot.brand : '${lot.brand} ${lot.variant}';

    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: onTap,
      child: Ink(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: selected ? palette.warningSoft : palette.surface,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: selected ? palette.warning : palette.surfaceBorder,
          ),
        ),
        child: Row(
          children: [
            Icon(
              selected ? Icons.check_circle_rounded : Icons.circle_outlined,
              color: selected ? palette.warning : palette.textSecondary,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    name,
                    style: TextStyle(
                      fontWeight: FontWeight.w900,
                      color: palette.textPrimary,
                    ),
                  ),
                  Text(
                    '${lot.stockCount} portii disponibile',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: palette.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _RoundStepperButton extends StatelessWidget {
  const _RoundStepperButton({
    required this.icon,
    required this.onTap,
  });

  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return IconButton.filledTonal(
      onPressed: onTap,
      icon: Icon(icon, color: palette.textPrimary),
    );
  }
}

class _StockToggle extends StatelessWidget {
  const _StockToggle({
    required this.title,
    required this.subtitle,
    required this.value,
    required this.onChanged,
  });

  final String title;
  final String subtitle;
  final bool value;
  final ValueChanged<bool>? onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 10, 10, 10),
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.45),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  subtitle,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: palette.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          Switch(
            value: value,
            onChanged: onChanged,
          ),
        ],
      ),
    );
  }
}

String _formatDuration(int seconds) {
  final minutes = seconds ~/ 60;
  final remainingSeconds = seconds % 60;
  return '$minutes:${remainingSeconds.toString().padLeft(2, '0')}';
}

class QuickDiaperSheet extends StatefulWidget {
  const QuickDiaperSheet({
    super.key,
    required this.childId,
    required this.childName,
    required this.diaperStock,
    required this.activeDiaperStock,
    required this.onAssignDiaperStock,
    required this.onSubmit,
  });

  final String childId;
  final String childName;
  final List<DiaperStockItem> diaperStock;
  final DiaperStockItem? activeDiaperStock;
  final Future<void> Function(String itemId) onAssignDiaperStock;
  final Future<void> Function({
    required DiaperChangeType type,
    String? diaperStockId,
    required bool consumeFromStock,
    String? notes,
  }) onSubmit;

  @override
  State<QuickDiaperSheet> createState() => _QuickDiaperSheetState();
}

class _QuickDiaperSheetState extends State<QuickDiaperSheet> {
  DiaperChangeType _selectedType = DiaperChangeType.wet;
  final TextEditingController _notesController = TextEditingController();
  String? _selectedStockId;
  bool _consumeFromStock = true;
  bool _saving = false;

  List<DiaperStockItem> get _availableStock {
    final items = widget.diaperStock
        .where((item) => item.stockCount > 0 || item.id == _selectedStockId)
        .toList(growable: false);
    items.sort((left, right) {
      if (left.id == _selectedStockId) {
        return -1;
      }
      if (right.id == _selectedStockId) {
        return 1;
      }
      return right.lastRestockDate.compareTo(left.lastRestockDate);
    });
    return items;
  }

  @override
  void initState() {
    super.initState();
    _selectedStockId = widget.activeDiaperStock?.id;
    _notesController.text = 'normal';
  }

  @override
  void didUpdateWidget(covariant QuickDiaperSheet oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (_selectedStockId == null && widget.activeDiaperStock != null) {
      _selectedStockId = widget.activeDiaperStock!.id;
    }
  }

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
              _StockToggle(
                title: 'Scade din stocul de scutece',
                subtitle: _selectedStockId == null
                    ? 'Alege un lot pentru consum automat.'
                    : 'Se va consuma 1 scutec din lotul selectat.',
                value: _consumeFromStock,
                onChanged: _selectedStockId == null
                    ? null
                    : (value) => setState(() => _consumeFromStock = value),
              ),
              const SizedBox(height: 16),
              const _SheetFieldLabel(label: 'Lot scutece'),
              const SizedBox(height: 8),
              if (_availableStock.isEmpty)
                Text(
                  'Nu exista stocuri disponibile. Schimbarea se poate salva fara consum din stoc.',
                  style: TextStyle(
                    color: palette.textSecondary,
                    fontWeight: FontWeight.w700,
                  ),
                )
              else
                Column(
                  children: [
                    for (final item in _availableStock)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: _DiaperStockTile(
                          item: item,
                          selected: item.id == _selectedStockId,
                          onTap: () => _selectStock(item.id),
                        ),
                      ),
                  ],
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
      diaperStockId: _selectedStockId,
      consumeFromStock: _consumeFromStock && _selectedStockId != null,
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

  Future<void> _selectStock(String itemId) async {
    await widget.onAssignDiaperStock(itemId);
    if (mounted) {
      setState(() {
        _selectedStockId = itemId;
        _consumeFromStock = true;
      });
    }
  }
}

class _DiaperStockTile extends StatelessWidget {
  const _DiaperStockTile({
    required this.item,
    required this.selected,
    required this.onTap,
  });

  final DiaperStockItem item;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final color = switch (item.status()) {
      DiaperStockStatus.critical => palette.danger,
      DiaperStockStatus.low => palette.warning,
      DiaperStockStatus.ok => palette.success,
    };

    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: onTap,
      child: Ink(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: selected ? palette.successSoft : palette.surface,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: selected ? palette.success : palette.surfaceBorder,
          ),
        ),
        child: Row(
          children: [
            Icon(
              selected ? Icons.check_circle_rounded : Icons.circle_outlined,
              color: selected ? palette.success : palette.textSecondary,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${item.displayBrand} ${item.size.label}',
                    style: TextStyle(
                      fontWeight: FontWeight.w900,
                      color: palette.textPrimary,
                    ),
                  ),
                  Text(
                    '${item.stockCount} bucati ramase',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: palette.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
            Container(
              width: 10,
              height: 10,
              decoration: BoxDecoration(color: color, shape: BoxShape.circle),
            ),
          ],
        ),
      ),
    );
  }
}

class QuickDoseSheet extends StatefulWidget {
  const QuickDoseSheet({
    super.key,
    required this.childName,
    required this.treatment,
    this.medicine,
    required this.nextDoseLabel,
    required this.onSubmit,
  });

  final String childName;
  final Treatment treatment;
  final Medicine? medicine;
  final String nextDoseLabel;
  final Future<void> Function({
    String? notes,
    required bool consumeFromStock,
  }) onSubmit;

  @override
  State<QuickDoseSheet> createState() => _QuickDoseSheetState();
}

class _QuickDoseSheetState extends State<QuickDoseSheet> {
  final TextEditingController _notesController = TextEditingController();
  bool _consumeFromStock = true;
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
                medicine: widget.medicine,
                nextDoseLabel: widget.nextDoseLabel,
              ),
              const SizedBox(height: 16),
              _StockToggle(
                title: 'Scade din stocul de medicamente',
                subtitle: widget.medicine == null
                    ? 'Nu am gasit medicamentul in inventar dupa nume.'
                    : 'Disponibil: ${widget.medicine!.quantity.toStringAsFixed(widget.medicine!.quantity.truncateToDouble() == widget.medicine!.quantity ? 0 : 1)} ${widget.medicine!.unit.label}',
                value: _consumeFromStock,
                onChanged: widget.medicine == null
                    ? null
                    : (value) => setState(() => _consumeFromStock = value),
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
      notes:
          _notesController.text.trim().isEmpty ? null : _notesController.text,
      consumeFromStock: _consumeFromStock && widget.medicine != null,
    );
    if (mounted) {
      Navigator.of(context).pop(true);
    }
  }
}

class _DoseInfoCard extends StatelessWidget {
  const _DoseInfoCard({
    required this.treatment,
    required this.medicine,
    required this.nextDoseLabel,
  });

  final Treatment treatment;
  final Medicine? medicine;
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
          if (medicine != null) ...[
            const SizedBox(height: 8),
            Text(
              'Inventar: ${medicine!.quantity.toStringAsFixed(medicine!.quantity.truncateToDouble() == medicine!.quantity ? 0 : 1)} ${medicine!.unit.label}',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w800,
                color:
                    medicine!.isLowStock() ? palette.warning : palette.success,
              ),
            ),
          ],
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
