import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/temperature/domain/models/temperature_entry.dart';
import 'package:flutter/material.dart';

class TemperaturePage extends StatefulWidget {
  const TemperaturePage({super.key});

  @override
  State<TemperaturePage> createState() => _TemperaturePageState();
}

class _TemperaturePageState extends State<TemperaturePage> {
  TemperatureUnit _selectedUnit = TemperatureUnit.celsius;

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

    final child = controller.activeChild;
    final temperatures = child == null
        ? const <TemperatureEntry>[]
        : controller.temperaturesForChild(child.id);
    final latest = temperatures.isEmpty ? null : temperatures.first;
    final average = temperatures.isEmpty
        ? null
        : temperatures.fold<double>(0, (sum, item) => sum + item.valueCelsius) /
            temperatures.length;
    final maxTemp = temperatures.isEmpty
        ? null
        : temperatures
            .map((item) => item.valueCelsius)
            .reduce((left, right) => left > right ? left : right);
    final weekly = _lastSevenDays(temperatures);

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
              _PageHeader(
                title: 'Temperatura',
                subtitle: child == null
                    ? 'Niciun copil selectat'
                    : 'Monitorizare temperatura pentru ${child.name}',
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
                          _UnitSelector(
                            value: _selectedUnit,
                            onChanged: (value) =>
                                setState(() => _selectedUnit = value),
                          ),
                          const SizedBox(height: 18),
                          _HeroCard(
                            latest: latest,
                            selectedUnit: _selectedUnit,
                          ),
                          const SizedBox(height: 18),
                          Wrap(
                            spacing: 12,
                            runSpacing: 12,
                            children: [
                              _SummaryCard(
                                title: 'Ultima valoare',
                                value: latest == null
                                    ? 'Fara date'
                                    : _formatTemperature(
                                        latest.valueCelsius, _selectedUnit),
                                caption: latest == null
                                    ? 'Adauga prima inregistrare'
                                    : _temperatureStatus(latest.valueCelsius),
                                icon: Icons.device_thermostat_rounded,
                                accent: palette.danger,
                                softAccent: palette.dangerSoft,
                              ),
                              _SummaryCard(
                                title: 'Media',
                                value: average == null
                                    ? 'N/A'
                                    : _formatTemperature(
                                        average, _selectedUnit),
                                caption: 'Pe toate inregistrarile',
                                icon: Icons.monitor_heart_rounded,
                                accent: palette.primary,
                                softAccent: palette.primarySoft,
                              ),
                              _SummaryCard(
                                title: 'Maxim',
                                value: maxTemp == null
                                    ? 'N/A'
                                    : _formatTemperature(
                                        maxTemp, _selectedUnit),
                                caption: 'Cea mai ridicata valoare',
                                icon: Icons.local_fire_department_rounded,
                                accent: palette.warning,
                                softAccent: palette.warningSoft,
                              ),
                            ],
                          ),
                          const SizedBox(height: 20),
                          _SectionCard(
                            title: 'Ultimele 7 zile',
                            subtitle: 'Evolutia temperaturii medii zilnice',
                            child: weekly.every(
                                    (item) => item.averageCelsius == null)
                                ? const _EmptyTrendState()
                                : _WeeklyTemperatureTrend(
                                    buckets: weekly,
                                    selectedUnit: _selectedUnit,
                                  ),
                          ),
                          const SizedBox(height: 20),
                          _SectionCard(
                            title: 'Istoric',
                            subtitle: temperatures.isEmpty
                                ? 'Nu exista inca inregistrari'
                                : '${temperatures.length} inregistrari disponibile',
                            child: temperatures.isEmpty
                                ? const _EmptyHistoryState()
                                : Column(
                                    children: [
                                      for (var index = 0;
                                          index < temperatures.length;
                                          index++)
                                        _TemperatureHistoryCard(
                                          item: temperatures[index],
                                          selectedUnit: _selectedUnit,
                                          isLast:
                                              index == temperatures.length - 1,
                                          onEdit: () => _openEditor(
                                            context,
                                            entry: temperatures[index],
                                          ),
                                          onDelete: () => _confirmDelete(
                                            context,
                                            temperatures[index],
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
                label: 'Adauga temperatura',
                onPressed: child == null ? null : () => _openEditor(context),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _openEditor(
    BuildContext context, {
    TemperatureEntry? entry,
  }) async {
    final controller = AppScope.of(context);
    final child = controller.activeChild;
    if (child == null) {
      return;
    }

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) {
        return _TemperatureEditorSheet(
          initialEntry: entry,
          initialUnit: _selectedUnit,
          onSubmitted: ({
            required double valueCelsius,
            required DateTime occurredAt,
            required TemperatureUnit originalUnit,
            String? notes,
          }) async {
            if (entry == null) {
              await controller.addTemperature(
                childId: child.id,
                valueCelsius: valueCelsius,
                occurredAt: occurredAt,
                originalUnit: originalUnit,
                notes: notes,
              );
            } else {
              await controller.updateTemperature(
                id: entry.id,
                valueCelsius: valueCelsius,
                occurredAt: occurredAt,
                originalUnit: originalUnit,
                notes: notes,
              );
            }
            if (mounted) {
              setState(() => _selectedUnit = originalUnit);
            }
          },
        );
      },
    );
  }

  Future<void> _confirmDelete(
      BuildContext context, TemperatureEntry entry) async {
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
            '${_formatTemperature(entry.valueCelsius, _selectedUnit)} • ${_dateTimeLabel(entry.occurredAt)}',
            style: TextStyle(color: palette.textSecondary),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: Text('Renunta',
                  style: TextStyle(color: palette.textSecondary)),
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

    if (confirmed == true && mounted) {
      await controller.deleteTemperature(entry.id);
    }
  }
}

class _PageHeader extends StatelessWidget {
  const _PageHeader({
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

class _UnitSelector extends StatelessWidget {
  const _UnitSelector({
    required this.value,
    required this.onChanged,
  });

  final TemperatureUnit value;
  final ValueChanged<TemperatureUnit> onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final units = [
      (TemperatureUnit.celsius, '°C'),
      (TemperatureUnit.fahrenheit, '°F'),
      (TemperatureUnit.kelvin, 'K'),
    ];

    return Row(
      children: [
        for (var index = 0; index < units.length; index++) ...[
          Expanded(
            child: InkWell(
              borderRadius: BorderRadius.circular(18),
              onTap: () => onChanged(units[index].$1),
              child: Ink(
                padding: const EdgeInsets.symmetric(vertical: 12),
                decoration: BoxDecoration(
                  color: value == units[index].$1
                      ? palette.dangerSoft
                      : palette.surface,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(
                    color: value == units[index].$1
                        ? palette.danger
                        : palette.surfaceBorder,
                  ),
                ),
                child: Center(
                  child: Text(
                    units[index].$2,
                    style: TextStyle(
                      fontWeight: FontWeight.w900,
                      color: value == units[index].$1
                          ? palette.danger
                          : palette.textSecondary,
                    ),
                  ),
                ),
              ),
            ),
          ),
          if (index != units.length - 1) const SizedBox(width: 10),
        ],
      ],
    );
  }
}

class _HeroCard extends StatelessWidget {
  const _HeroCard({
    required this.latest,
    required this.selectedUnit,
  });

  final TemperatureEntry? latest;
  final TemperatureUnit selectedUnit;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final temperature = latest?.valueCelsius ?? 37.0;
    final status = _temperatureStatus(temperature);
    final color = _temperatureColor(palette, temperature);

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
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Valoare curenta',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.5,
                    color: palette.textSecondary,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  _formatTemperature(temperature, selectedUnit),
                  style: TextStyle(
                    fontSize: 34,
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  latest == null ? 'Fara inregistrari' : status,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: color,
                  ),
                ),
                if (latest case final current?) ...[
                  const SizedBox(height: 4),
                  Text(
                    _dateTimeLabel(current.occurredAt),
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: palette.textSecondary,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 18),
          Container(
            width: 52,
            height: 180,
            decoration: BoxDecoration(
              color: palette.backgroundGradient.first,
              borderRadius: BorderRadius.circular(999),
            ),
            child: Align(
              alignment: Alignment.bottomCenter,
              child: Container(
                width: 52,
                height: 52 + (_temperaturePercent(temperature) * 1.28),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [color.withValues(alpha: 0.75), color],
                  ),
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _SummaryCard extends StatelessWidget {
  const _SummaryCard({
    required this.title,
    required this.value,
    required this.caption,
    required this.icon,
    required this.accent,
    required this.softAccent,
  });

  final String title;
  final String value;
  final String caption;
  final IconData icon;
  final Color accent;
  final Color softAccent;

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
          boxShadow: [
            BoxShadow(
              color: palette.surfaceShadow.withValues(alpha: 0.5),
              blurRadius: 14,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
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
            const SizedBox(height: 14),
            Text(
              title,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.4,
                color: palette.textSecondary,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              value,
              style: TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.w900,
                color: palette.textPrimary,
              ),
            ),
            const SizedBox(height: 4),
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
            color: palette.surfaceShadow.withValues(alpha: 0.48),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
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
          const SizedBox(height: 4),
          Text(
            subtitle,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 16),
          child,
        ],
      ),
    );
  }
}

class _WeeklyTemperatureTrend extends StatelessWidget {
  const _WeeklyTemperatureTrend({
    required this.buckets,
    required this.selectedUnit,
  });

  final List<_TemperatureBucket> buckets;
  final TemperatureUnit selectedUnit;

  @override
  Widget build(BuildContext context) {
    final maxValue = buckets
        .where((item) => item.averageCelsius != null)
        .fold<double>(37.0, (max, item) {
      final value = item.averageCelsius!;
      return value > max ? value : max;
    });

    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        for (var index = 0; index < buckets.length; index++) ...[
          Expanded(
            child: _TrendBar(
              bucket: buckets[index],
              maxValue: maxValue,
              selectedUnit: selectedUnit,
            ),
          ),
          if (index != buckets.length - 1) const SizedBox(width: 10),
        ],
      ],
    );
  }
}

class _TrendBar extends StatelessWidget {
  const _TrendBar({
    required this.bucket,
    required this.maxValue,
    required this.selectedUnit,
  });

  final _TemperatureBucket bucket;
  final double maxValue;
  final TemperatureUnit selectedUnit;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final value = bucket.averageCelsius;
    final safeValue = value ?? 35.0;
    final normalized = value == null
        ? 0.08
        : ((safeValue - 35.0) / (maxValue - 35.0 + 0.0001)).clamp(0.08, 1.0);
    final color = _temperatureColor(palette, safeValue);

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          value == null ? '—' : _formatTemperature(safeValue, selectedUnit),
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            color: palette.textSecondary,
          ),
        ),
        const SizedBox(height: 8),
        Container(
          height: 132,
          decoration: BoxDecoration(
            color: palette.backgroundGradient.first,
            borderRadius: BorderRadius.circular(16),
          ),
          alignment: Alignment.bottomCenter,
          padding: const EdgeInsets.all(8),
          child: FractionallySizedBox(
            heightFactor: normalized,
            widthFactor: 1,
            child: Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [color.withValues(alpha: 0.65), color],
                ),
                borderRadius: BorderRadius.circular(12),
              ),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          _dayLabel(bucket.day),
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            color: palette.textSecondary,
          ),
        ),
      ],
    );
  }
}

class _TemperatureHistoryCard extends StatelessWidget {
  const _TemperatureHistoryCard({
    required this.item,
    required this.selectedUnit,
    required this.isLast,
    required this.onEdit,
    required this.onDelete,
  });

  final TemperatureEntry item;
  final TemperatureUnit selectedUnit;
  final bool isLast;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final color = _temperatureColor(palette, item.valueCelsius);

    return Container(
      margin: EdgeInsets.only(bottom: isLast ? 0 : 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: palette.backgroundGradient.first,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Icon(Icons.device_thermostat_rounded, color: color),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        _formatTemperature(item.valueCelsius, selectedUnit),
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w900,
                          color: palette.textPrimary,
                        ),
                      ),
                    ),
                    Text(
                      _temperatureStatus(item.valueCelsius),
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w900,
                        color: color,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  _dateTimeLabel(item.occurredAt),
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: palette.textSecondary,
                  ),
                ),
                if ((item.notes ?? '').trim().isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(
                    item.notes!,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: palette.textPrimary,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 12),
          Column(
            children: [
              IconButton(
                onPressed: onEdit,
                style:
                    IconButton.styleFrom(backgroundColor: palette.primarySoft),
                icon: Icon(Icons.edit_rounded, color: palette.primary),
              ),
              const SizedBox(height: 8),
              IconButton(
                onPressed: onDelete,
                style:
                    IconButton.styleFrom(backgroundColor: palette.dangerSoft),
                icon: Icon(Icons.delete_outline_rounded, color: palette.danger),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _EmptyTrendState extends StatelessWidget {
  const _EmptyTrendState();

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 26),
        child: Column(
          children: [
            Icon(Icons.auto_graph_rounded,
                size: 36, color: palette.textSecondary),
            const SizedBox(height: 10),
            Text(
              'Nu exista inca suficient istoric pentru grafic.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontWeight: FontWeight.w700,
                color: palette.textSecondary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _EmptyHistoryState extends StatelessWidget {
  const _EmptyHistoryState();

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 28),
        child: Column(
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: palette.dangerSoft,
                borderRadius: BorderRadius.circular(22),
              ),
              child: Icon(Icons.device_thermostat_rounded,
                  size: 34, color: palette.danger),
            ),
            const SizedBox(height: 14),
            Text(
              'Nu exista inca temperaturi salvate.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w800,
                color: palette.textPrimary,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'Adauga prima inregistrare din butonul de mai jos.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 13,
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
              backgroundColor: palette.danger,
              foregroundColor: palette.surface,
              padding: const EdgeInsets.symmetric(vertical: 16),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(18),
              ),
            ),
            icon: const Icon(Icons.add_rounded),
            label: Text(
              label,
              style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15),
            ),
          ),
        ),
      ),
    );
  }
}

class _TemperatureEditorSheet extends StatefulWidget {
  const _TemperatureEditorSheet({
    required this.onSubmitted,
    required this.initialUnit,
    this.initialEntry,
  });

  final TemperatureEntry? initialEntry;
  final TemperatureUnit initialUnit;
  final Future<void> Function({
    required double valueCelsius,
    required DateTime occurredAt,
    required TemperatureUnit originalUnit,
    String? notes,
  }) onSubmitted;

  @override
  State<_TemperatureEditorSheet> createState() =>
      _TemperatureEditorSheetState();
}

class _TemperatureEditorSheetState extends State<_TemperatureEditorSheet> {
  late TemperatureUnit _selectedUnit;
  late DateTime _selectedDate;
  late TimeOfDay _selectedTime;
  final TextEditingController _valueController = TextEditingController();
  final TextEditingController _notesController = TextEditingController();
  String? _errorText;
  bool _saving = false;

  bool get _isEditing => widget.initialEntry != null;

  @override
  void initState() {
    super.initState();
    final initial = widget.initialEntry;
    _selectedUnit = initial?.originalUnit ?? widget.initialUnit;
    final initialDate = initial?.occurredAt ?? DateTime.now();
    _selectedDate = DateUtils.dateOnly(initialDate);
    _selectedTime = TimeOfDay.fromDateTime(initialDate);
    _valueController.text = initial == null
        ? '37.0'
        : _convertFromCelsius(initial.valueCelsius, _selectedUnit)
            .toStringAsFixed(1);
    _notesController.text = initial?.notes ?? '';
  }

  @override
  void dispose() {
    _valueController.dispose();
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
              Row(
                children: [
                  Expanded(
                    child: Text(
                      _isEditing ? 'Editeaza temperatura' : 'Temperatura noua',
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
              const SizedBox(height: 16),
              _UnitSelector(
                value: _selectedUnit,
                onChanged: (value) => setState(() {
                  final raw = double.tryParse(
                      _valueController.text.trim().replaceAll(',', '.'));
                  if (raw != null) {
                    final celsius = _convertToCelsius(raw, _selectedUnit);
                    _valueController.text =
                        _convertFromCelsius(celsius, value).toStringAsFixed(1);
                  }
                  _selectedUnit = value;
                }),
              ),
              const SizedBox(height: 16),
              const _SheetLabel(label: 'Valoare'),
              const SizedBox(height: 8),
              TextField(
                controller: _valueController,
                keyboardType:
                    const TextInputType.numberWithOptions(decimal: true),
                decoration: _inputDecoration(
                  context,
                  hintText: '37.0',
                  errorText: _errorText,
                ),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: _DateTimeField(
                      label: 'Data',
                      value: _dateLabel(_selectedDate),
                      icon: Icons.calendar_month_rounded,
                      onTap: _saving ? null : () => _pickDate(context),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _DateTimeField(
                      label: 'Ora',
                      value: _selectedTime.format(context),
                      icon: Icons.schedule_rounded,
                      onTap: _saving ? null : () => _pickTime(context),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              const _SheetLabel(label: 'Note'),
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
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: _saving ? null : _submit,
                  style: FilledButton.styleFrom(
                    backgroundColor: palette.danger,
                    foregroundColor: palette.surface,
                    padding: const EdgeInsets.symmetric(vertical: 15),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                  ),
                  child: _saving
                      ? SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: palette.surface,
                          ),
                        )
                      : Text(
                          _isEditing ? 'Actualizeaza' : 'Salveaza',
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

  Future<void> _pickDate(BuildContext context) async {
    final pickedDate = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime.now().subtract(const Duration(days: 3650)),
      lastDate: DateTime.now(),
    );
    if (pickedDate != null) {
      setState(() => _selectedDate = DateUtils.dateOnly(pickedDate));
    }
  }

  Future<void> _pickTime(BuildContext context) async {
    final pickedTime = await showTimePicker(
      context: context,
      initialTime: _selectedTime,
    );
    if (pickedTime != null) {
      setState(() => _selectedTime = pickedTime);
    }
  }

  Future<void> _submit() async {
    final raw =
        double.tryParse(_valueController.text.trim().replaceAll(',', '.'));
    if (raw == null) {
      setState(() => _errorText = 'Introdu o valoare valida.');
      return;
    }

    final celsius = _convertToCelsius(raw, _selectedUnit);
    if (celsius < 30 || celsius > 45) {
      setState(
          () => _errorText = 'Valoarea este in afara intervalului acceptat.');
      return;
    }

    final occurredAt = DateTime(
      _selectedDate.year,
      _selectedDate.month,
      _selectedDate.day,
      _selectedTime.hour,
      _selectedTime.minute,
    );

    setState(() {
      _saving = true;
      _errorText = null;
    });

    await widget.onSubmitted(
      valueCelsius: celsius,
      occurredAt: occurredAt,
      originalUnit: _selectedUnit,
      notes: _notesController.text,
    );

    if (mounted) {
      Navigator.of(context).pop();
    }
  }
}

class _DateTimeField extends StatelessWidget {
  const _DateTimeField({
    required this.label,
    required this.value,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final String value;
  final IconData icon;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SheetLabel(label: label),
        const SizedBox(height: 8),
        InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: Ink(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
            decoration: BoxDecoration(
              color: palette.backgroundGradient.first,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: palette.surfaceBorder),
            ),
            child: Row(
              children: [
                Icon(icon, color: palette.danger),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    value,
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
      ],
    );
  }
}

class _SheetLabel extends StatelessWidget {
  const _SheetLabel({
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
      borderSide: BorderSide(color: palette.danger, width: 1.5),
    ),
  );
}

List<_TemperatureBucket> _lastSevenDays(List<TemperatureEntry> items) {
  final now = DateTime.now();
  final buckets = <_TemperatureBucket>[];
  for (var offset = 6; offset >= 0; offset--) {
    final day = DateUtils.dateOnly(now.subtract(Duration(days: offset)));
    final entries = items
        .where((item) => DateUtils.isSameDay(item.occurredAt, day))
        .toList(growable: false);
    final average = entries.isEmpty
        ? null
        : entries.fold<double>(0, (sum, item) => sum + item.valueCelsius) /
            entries.length;
    buckets.add(_TemperatureBucket(day: day, averageCelsius: average));
  }
  return buckets;
}

double _convertToCelsius(double value, TemperatureUnit unit) {
  return switch (unit) {
    TemperatureUnit.celsius => value,
    TemperatureUnit.fahrenheit => (value - 32) * 5 / 9,
    TemperatureUnit.kelvin => value - 273.15,
  };
}

double _convertFromCelsius(double value, TemperatureUnit unit) {
  return switch (unit) {
    TemperatureUnit.celsius => value,
    TemperatureUnit.fahrenheit => (value * 9 / 5) + 32,
    TemperatureUnit.kelvin => value + 273.15,
  };
}

String _formatTemperature(double celsius, TemperatureUnit unit) {
  final value = _convertFromCelsius(celsius, unit);
  final suffix = switch (unit) {
    TemperatureUnit.celsius => '°C',
    TemperatureUnit.fahrenheit => '°F',
    TemperatureUnit.kelvin => 'K',
  };
  return '${value.toStringAsFixed(1)} $suffix';
}

String _temperatureStatus(double celsius) {
  if (celsius < 36.0) return 'Scazuta';
  if (celsius < 37.0) return 'Normala joasa';
  if (celsius < 38.0) return 'Normala';
  if (celsius < 39.0) return 'Crescuta';
  return 'Febra';
}

Color _temperatureColor(DashboardPalette palette, double celsius) {
  if (celsius < 36.0) return palette.tertiary;
  if (celsius < 37.0) return palette.success;
  if (celsius < 38.0) return palette.primary;
  if (celsius < 39.0) return palette.warning;
  return palette.danger;
}

double _temperaturePercent(double celsius) {
  return (((celsius - 35.0) / 7.0) * 100).clamp(0.0, 100.0);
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

String _timeLabel(DateTime date) {
  final hour = date.hour.toString().padLeft(2, '0');
  final minute = date.minute.toString().padLeft(2, '0');
  return '$hour:$minute';
}

String _dateTimeLabel(DateTime date) =>
    '${_dateLabel(date)} • ${_timeLabel(date)}';

String _dayLabel(DateTime date) {
  return switch (date.weekday) {
    DateTime.monday => 'Lun',
    DateTime.tuesday => 'Mar',
    DateTime.wednesday => 'Mie',
    DateTime.thursday => 'Joi',
    DateTime.friday => 'Vin',
    DateTime.saturday => 'Sam',
    _ => 'Dum',
  };
}

class _TemperatureBucket {
  const _TemperatureBucket({
    required this.day,
    required this.averageCelsius,
  });

  final DateTime day;
  final double? averageCelsius;
}
