import 'dart:math' as math;

import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/children/domain/models/child.dart';
import 'package:bebelul_meu_mobile/features/measurements/domain/models/measurement.dart';
import 'package:flutter/material.dart';

String _trimmedNumber(String value) {
  return value
      .replaceFirst(RegExp(r'0+$'), '')
      .replaceFirst(RegExp(r'\.$'), '');
}

String _unitLabelForType(MeasurementType type) {
  return switch (type) {
    MeasurementType.weight => 'kg',
    MeasurementType.height => 'cm',
    MeasurementType.headCircumference => 'cm',
  };
}

String _formatMeasurementValueFromBase(
  MeasurementType type,
  double value, {
  bool includeUnit = true,
}) {
  final formatted = switch (type) {
    MeasurementType.weight => _trimmedNumber((value / 1000).toStringAsFixed(2)),
    MeasurementType.height => _trimmedNumber(value.toStringAsFixed(1)),
    MeasurementType.headCircumference =>
      _trimmedNumber(value.toStringAsFixed(1)),
  };

  if (!includeUnit) {
    return formatted;
  }

  return '$formatted ${_unitLabelForType(type)}';
}

class MeasurementsPage extends StatefulWidget {
  const MeasurementsPage({super.key});

  @override
  State<MeasurementsPage> createState() => _MeasurementsPageState();
}

class _MeasurementsPageState extends State<MeasurementsPage> {
  MeasurementType _selectedType = MeasurementType.weight;

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;

    if (!controller.isReady) {
      return Scaffold(
        backgroundColor: palette.backgroundGradient.first,
        body: Center(
          child: CircularProgressIndicator(
            color: palette.primary,
          ),
        ),
      );
    }

    final activeChild = controller.activeChild;
    final measurements = activeChild == null
        ? const <Measurement>[]
        : controller.measurementsForChild(activeChild.id, type: _selectedType);
    final latest = measurements.isEmpty ? null : measurements.first;
    final previous = measurements.length > 1 ? measurements[1] : null;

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
              _MeasurementsHeader(
                title: 'Masuratori',
                subtitle: activeChild == null
                    ? 'Niciun copil selectat'
                    : 'Istoric de crestere pentru ${activeChild.name}',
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
                          _MeasurementTypeSelector(
                            value: _selectedType,
                            onChanged: (value) =>
                                setState(() => _selectedType = value),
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
                                    : _formatMeasurementValue(latest),
                                caption: latest == null
                                    ? 'Adauga prima masuratoare'
                                    : _formatDate(latest.date),
                                icon: _iconForType(_selectedType),
                                accent: _accentForType(palette, _selectedType),
                                softAccent:
                                    _softAccentForType(palette, _selectedType),
                              ),
                              _SummaryCard(
                                title: 'Total inregistrari',
                                value: '${measurements.length}',
                                caption: _labelForType(_selectedType),
                                icon: Icons.timeline_rounded,
                                accent: palette.secondary,
                                softAccent: palette.secondarySoft,
                              ),
                              _SummaryCard(
                                title: 'Trend recent',
                                value: _formatTrend(latest, previous),
                                caption: previous == null
                                    ? 'Mai sunt necesare cel putin 2 valori'
                                    : 'Comparat cu ${_formatDate(previous.date)}',
                                icon: Icons.insights_rounded,
                                accent: palette.tertiary,
                                softAccent: palette.tertiarySoft,
                              ),
                            ],
                          ),
                          const SizedBox(height: 20),
                          _SectionCard(
                            title: 'Grafic de crestere',
                            subtitle: measurements.isEmpty
                                ? 'Graficul apare dupa primele inregistrari'
                                : 'Trend vizual pentru ${_labelForType(_selectedType).toLowerCase()}',
                            child: measurements.isEmpty
                                ? const _EmptyChartState()
                                : _GrowthChartCard(
                                    measurements: measurements,
                                    type: _selectedType,
                                  ),
                          ),
                          const SizedBox(height: 20),
                          _SectionCard(
                            title: 'Istoric',
                            subtitle: _historySubtitle(measurements.length),
                            child: measurements.isEmpty
                                ? _EmptyMeasurementsState(
                                    label: _labelForType(_selectedType),
                                  )
                                : Column(
                                    children: [
                                      for (var index = 0;
                                          index < measurements.length;
                                          index++)
                                        _MeasurementHistoryCard(
                                          measurement: measurements[index],
                                          child: activeChild!,
                                          isLast:
                                              index == measurements.length - 1,
                                          onEdit: () => _openMeasurementSheet(
                                            context,
                                            measurement: measurements[index],
                                          ),
                                          onDelete: () => _confirmDelete(
                                            context,
                                            measurements[index].id,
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
                label: 'Adauga masuratoare',
                onPressed: activeChild == null
                    ? null
                    : () => _openMeasurementSheet(context),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _confirmDelete(BuildContext context, String id) async {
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
            'Stergi masuratoarea?',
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
              style: FilledButton.styleFrom(
                backgroundColor: palette.danger,
              ),
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: const Text('Sterge'),
            ),
          ],
        );
      },
    );

    if (confirmed == true && mounted) {
      await controller.deleteMeasurement(id);
    }
  }

  Future<void> _openMeasurementSheet(
    BuildContext context, {
    Measurement? measurement,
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
        return _MeasurementEditorSheet(
          child: child,
          initialType: measurement?.type ?? _selectedType,
          initialMeasurement: measurement,
          onSubmitted: ({
            required MeasurementType type,
            required double baseValue,
            required DateTime date,
            String? notes,
          }) async {
            setState(() => _selectedType = type);
            if (measurement == null) {
              await controller.addMeasurement(
                type: type,
                baseValue: baseValue,
                date: date,
                notes: notes,
              );
              return;
            }

            await controller.updateMeasurement(
              id: measurement.id,
              type: type,
              baseValue: baseValue,
              date: date,
              notes: notes,
            );
          },
        );
      },
    );
  }

  String _historySubtitle(int count) {
    if (count == 0) {
      return 'Nu exista inca masuratori pentru categoria selectata';
    }

    return '$count inregistrari disponibile';
  }

  IconData _iconForType(MeasurementType type) {
    return switch (type) {
      MeasurementType.weight => Icons.monitor_weight_rounded,
      MeasurementType.height => Icons.height_rounded,
      MeasurementType.headCircumference => Icons.face_rounded,
    };
  }

  Color _accentForType(DashboardPalette palette, MeasurementType type) {
    return switch (type) {
      MeasurementType.weight => palette.tertiary,
      MeasurementType.height => palette.primary,
      MeasurementType.headCircumference => palette.secondary,
    };
  }

  Color _softAccentForType(DashboardPalette palette, MeasurementType type) {
    return switch (type) {
      MeasurementType.weight => palette.tertiarySoft,
      MeasurementType.height => palette.primarySoft,
      MeasurementType.headCircumference => palette.secondarySoft,
    };
  }

  String _labelForType(MeasurementType type) {
    return switch (type) {
      MeasurementType.weight => 'Greutate',
      MeasurementType.height => 'Inaltime',
      MeasurementType.headCircumference => 'Circumferinta capului',
    };
  }

  String _formatMeasurementValue(Measurement measurement) {
    return _formatMeasurementValueFromBase(measurement.type, measurement.value);
  }

  String _formatDate(DateTime date) {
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

  String _formatTrend(Measurement? latest, Measurement? previous) {
    if (latest == null || previous == null) {
      return 'N/A';
    }

    final delta = latest.value - previous.value;
    if (latest.type == MeasurementType.weight) {
      final deltaKg = delta / 1000;
      return '${deltaKg >= 0 ? '+' : ''}${deltaKg.toStringAsFixed(2)} kg';
    }

    return '${delta >= 0 ? '+' : ''}${delta.toStringAsFixed(1)} cm';
  }
}

class _MeasurementsHeader extends StatelessWidget {
  const _MeasurementsHeader({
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
      subtitle: 'Schimba rapid contextul pentru modulul curent',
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
                        isSelected ? palette.primary : palette.tertiarySoft,
                    child: Text(
                      child.name.characters.first.toUpperCase(),
                      style: TextStyle(
                        fontWeight: FontWeight.w900,
                        color: isSelected ? palette.surface : palette.tertiary,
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

class _MeasurementTypeSelector extends StatelessWidget {
  const _MeasurementTypeSelector({
    required this.value,
    required this.onChanged,
  });

  final MeasurementType value;
  final ValueChanged<MeasurementType> onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final items = [
      (MeasurementType.weight, 'Greutate', Icons.monitor_weight_rounded),
      (MeasurementType.height, 'Inaltime', Icons.height_rounded),
      (MeasurementType.headCircumference, 'Cap', Icons.face_rounded),
    ];

    return Wrap(
      spacing: 10,
      runSpacing: 10,
      children: items.map((item) {
        final selected = item.$1 == value;
        final fill = selected ? palette.tertiarySoft : palette.surface;
        final border = selected ? palette.tertiary : palette.surfaceBorder;
        final fg = selected ? palette.tertiary : palette.textSecondary;

        return InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () => onChanged(item.$1),
          child: Ink(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              color: fill,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: border),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(item.$3, size: 18, color: fg),
                const SizedBox(width: 8),
                Text(
                  item.$2,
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
              color: palette.surfaceShadow.withValues(alpha: 0.4),
              blurRadius: 16,
              offset: const Offset(0, 8),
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
                fontWeight: FontWeight.w800,
                color: palette.textSecondary,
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
            const SizedBox(height: 6),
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
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: palette.surface.withValues(alpha: 0.92),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: palette.surfaceBorder),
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
              fontSize: 12,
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

class _EmptyChartState extends StatelessWidget {
  const _EmptyChartState();

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 22),
      decoration: BoxDecoration(
        color: palette.backgroundGradient.first,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: palette.tertiarySoft,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Icon(
              Icons.insights_rounded,
              color: palette.tertiary,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Text(
              'Adauga cel putin o masuratoare ca sa vezi trendul vizual.',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w700,
                color: palette.textSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _GrowthChartCard extends StatelessWidget {
  const _GrowthChartCard({
    required this.measurements,
    required this.type,
  });

  final List<Measurement> measurements;
  final MeasurementType type;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final sorted = [...measurements]
      ..sort((left, right) => left.date.compareTo(right.date));
    final values = sorted.map((item) => item.value).toList(growable: false);
    final accent = switch (type) {
      MeasurementType.weight => palette.tertiary,
      MeasurementType.height => palette.primary,
      MeasurementType.headCircumference => palette.secondary,
    };
    final softAccent = switch (type) {
      MeasurementType.weight => palette.tertiarySoft,
      MeasurementType.height => palette.primarySoft,
      MeasurementType.headCircumference => palette.secondarySoft,
    };
    final latest = sorted.last;
    final previous = sorted.length > 1 ? sorted[sorted.length - 2] : null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: double.infinity,
          height: 220,
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 10),
          decoration: BoxDecoration(
            color: palette.backgroundGradient.first,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: palette.surfaceBorder),
          ),
          child: CustomPaint(
            painter: _TrendChartPainter(
              values: values,
              lineColor: accent,
              fillColor: softAccent,
              gridColor: palette.surfaceBorder,
              pointFill: palette.surface,
            ),
            child: const SizedBox.expand(),
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            _ChartMetaChip(
              label: 'Prima',
              value: _formatMeasurementValueFromBase(type, sorted.first.value),
            ),
            _ChartMetaChip(
              label: 'Ultima',
              value: _formatMeasurementValueFromBase(type, latest.value),
            ),
            _ChartMetaChip(
              label: 'Trend',
              value: previous == null
                  ? 'N/A'
                  : _trendLabel(type, latest.value - previous.value),
            ),
          ],
        ),
      ],
    );
  }

  String _trendLabel(MeasurementType type, double delta) {
    if (type == MeasurementType.weight) {
      final formatted = _trimmedNumber((delta / 1000).toStringAsFixed(2));
      return '${delta >= 0 ? '+' : ''}$formatted kg';
    }

    final formatted = _trimmedNumber(delta.toStringAsFixed(1));
    return '${delta >= 0 ? '+' : ''}$formatted cm';
  }
}

class _ChartMetaChip extends StatelessWidget {
  const _ChartMetaChip({
    required this.label,
    required this.value,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: palette.backgroundGradient.first,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: RichText(
        text: TextSpan(
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: palette.textSecondary,
          ),
          children: [
            TextSpan(text: '$label: '),
            TextSpan(
              text: value,
              style: TextStyle(
                fontWeight: FontWeight.w900,
                color: palette.textPrimary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _TrendChartPainter extends CustomPainter {
  _TrendChartPainter({
    required this.values,
    required this.lineColor,
    required this.fillColor,
    required this.gridColor,
    required this.pointFill,
  });

  final List<double> values;
  final Color lineColor;
  final Color fillColor;
  final Color gridColor;
  final Color pointFill;

  @override
  void paint(Canvas canvas, Size size) {
    const chartPadding = EdgeInsets.fromLTRB(12, 10, 12, 22);
    final chartRect = Rect.fromLTWH(
      chartPadding.left,
      chartPadding.top,
      size.width - chartPadding.horizontal,
      size.height - chartPadding.vertical,
    );

    final gridPaint = Paint()
      ..color = gridColor
      ..strokeWidth = 1;
    for (var index = 0; index < 4; index++) {
      final dy = chartRect.top + (chartRect.height / 3) * index;
      canvas.drawLine(
        Offset(chartRect.left, dy),
        Offset(chartRect.right, dy),
        gridPaint,
      );
    }

    if (values.isEmpty) {
      return;
    }

    final minValue = values.reduce(math.min);
    final maxValue = values.reduce(math.max);
    final range = math.max(1.0, maxValue - minValue);
    final stepX =
        values.length == 1 ? 0.0 : chartRect.width / (values.length - 1);
    final points = <Offset>[];

    for (var index = 0; index < values.length; index++) {
      final normalized = (values[index] - minValue) / range;
      final dx = chartRect.left + stepX * index;
      final dy = chartRect.bottom - normalized * chartRect.height;
      points.add(Offset(dx, dy));
    }

    final linePath = Path()..moveTo(points.first.dx, points.first.dy);
    for (var index = 1; index < points.length; index++) {
      final previous = points[index - 1];
      final current = points[index];
      final controlX = (previous.dx + current.dx) / 2;
      linePath.cubicTo(
          controlX, previous.dy, controlX, current.dy, current.dx, current.dy);
    }

    final fillPath = Path.from(linePath)
      ..lineTo(points.last.dx, chartRect.bottom)
      ..lineTo(points.first.dx, chartRect.bottom)
      ..close();

    canvas.drawPath(
      fillPath,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            fillColor.withValues(alpha: 0.55),
            fillColor.withValues(alpha: 0.06),
          ],
        ).createShader(chartRect),
    );

    canvas.drawPath(
      linePath,
      Paint()
        ..color = lineColor
        ..strokeWidth = 3
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );

    final outerPointPaint = Paint()..color = lineColor;
    final innerPointPaint = Paint()..color = pointFill;
    for (final point in points) {
      canvas.drawCircle(point, 5, outerPointPaint);
      canvas.drawCircle(point, 2.4, innerPointPaint);
    }
  }

  @override
  bool shouldRepaint(covariant _TrendChartPainter oldDelegate) {
    return oldDelegate.values != values ||
        oldDelegate.lineColor != lineColor ||
        oldDelegate.fillColor != fillColor ||
        oldDelegate.gridColor != gridColor ||
        oldDelegate.pointFill != pointFill;
  }
}

class _MeasurementHistoryCard extends StatelessWidget {
  const _MeasurementHistoryCard({
    required this.measurement,
    required this.child,
    required this.isLast,
    required this.onEdit,
    required this.onDelete,
  });

  final Measurement measurement;
  final Child child;
  final bool isLast;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Padding(
      padding: EdgeInsets.only(bottom: isLast ? 0 : 12),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: palette.surface,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: palette.surfaceBorder),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: _iconBackground(context, measurement.type),
                borderRadius: BorderRadius.circular(14),
              ),
              child: Icon(
                _iconForType(measurement.type),
                color: _iconForeground(context, measurement.type),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Text(
                          _formattedValue(measurement),
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w900,
                            color: palette.textPrimary,
                          ),
                        ),
                      ),
                      if (measurement.percentile != null)
                        Padding(
                          padding: const EdgeInsets.only(left: 8),
                          child: _PercentileBadge(measurement: measurement),
                        ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '${_formatDate(measurement.date)} • ${_ageLabel(child.birthDate, measurement.date)}',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: palette.textSecondary,
                    ),
                  ),
                  if (measurement.interpretation != null) ...[
                    const SizedBox(height: 6),
                    Text(
                      _interpretationLabel(measurement.interpretation!),
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: _interpretationColor(
                          context,
                          measurement.interpretation!,
                        ),
                      ),
                    ),
                  ],
                  if (measurement.notes != null &&
                      measurement.notes!.isNotEmpty) ...[
                    const SizedBox(height: 6),
                    Text(
                      measurement.notes!,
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
            const SizedBox(width: 8),
            Column(
              children: [
                IconButton(
                  onPressed: onEdit,
                  style: IconButton.styleFrom(
                    backgroundColor: palette.primarySoft,
                  ),
                  icon: Icon(Icons.edit_outlined, color: palette.primary),
                ),
                const SizedBox(height: 8),
                IconButton(
                  onPressed: onDelete,
                  style: IconButton.styleFrom(
                    backgroundColor: palette.dangerSoft,
                  ),
                  icon:
                      Icon(Icons.delete_outline_rounded, color: palette.danger),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  IconData _iconForType(MeasurementType type) {
    return switch (type) {
      MeasurementType.weight => Icons.monitor_weight_rounded,
      MeasurementType.height => Icons.height_rounded,
      MeasurementType.headCircumference => Icons.face_rounded,
    };
  }

  Color _iconForeground(BuildContext context, MeasurementType type) {
    final palette = context.dashboardPalette;
    return switch (type) {
      MeasurementType.weight => palette.tertiary,
      MeasurementType.height => palette.primary,
      MeasurementType.headCircumference => palette.secondary,
    };
  }

  Color _iconBackground(BuildContext context, MeasurementType type) {
    final palette = context.dashboardPalette;
    return switch (type) {
      MeasurementType.weight => palette.tertiarySoft,
      MeasurementType.height => palette.primarySoft,
      MeasurementType.headCircumference => palette.secondarySoft,
    };
  }

  String _formattedValue(Measurement item) {
    return _formatMeasurementValueFromBase(item.type, item.value);
  }

  String _formatDate(DateTime date) {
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

  String _ageLabel(DateTime birthDate, DateTime measurementDate) {
    final monthDelta = (measurementDate.year - birthDate.year) * 12 +
        measurementDate.month -
        birthDate.month;
    return '$monthDelta luni';
  }

  Color _interpretationColor(
    BuildContext context,
    MeasurementInterpretation interpretation,
  ) {
    final palette = context.dashboardPalette;
    return switch (interpretation) {
      MeasurementInterpretation.normal => palette.success,
      MeasurementInterpretation.low ||
      MeasurementInterpretation.high =>
        palette.warning,
      MeasurementInterpretation.severelyLow ||
      MeasurementInterpretation.severelyHigh =>
        palette.danger,
    };
  }

  String _interpretationLabel(MeasurementInterpretation interpretation) {
    return switch (interpretation) {
      MeasurementInterpretation.normal => 'In limite normale',
      MeasurementInterpretation.low => 'Usor sub medie',
      MeasurementInterpretation.high => 'Usor peste medie',
      MeasurementInterpretation.severelyLow => 'Mult sub medie',
      MeasurementInterpretation.severelyHigh => 'Mult peste medie',
    };
  }
}

class _PercentileBadge extends StatelessWidget {
  const _PercentileBadge({
    required this.measurement,
  });

  final Measurement measurement;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final interpretation = measurement.interpretation;
    final (background, foreground, border) = switch (interpretation) {
      MeasurementInterpretation.normal => (
          palette.successSoft,
          palette.success,
          palette.successBorder,
        ),
      MeasurementInterpretation.low || MeasurementInterpretation.high => (
          palette.warningSoft,
          palette.warning,
          palette.warningBorder,
        ),
      MeasurementInterpretation.severelyLow ||
      MeasurementInterpretation.severelyHigh =>
        (
          palette.dangerSoft,
          palette.danger,
          palette.dangerSoft,
        ),
      null => (
          palette.mutedSurface,
          palette.mutedForeground,
          palette.mutedBorder,
        ),
    };

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: border),
      ),
      child: Text(
        'P${measurement.percentile!.floor()}',
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w900,
          color: foreground,
        ),
      ),
    );
  }
}

class _EmptyMeasurementsState extends StatelessWidget {
  const _EmptyMeasurementsState({
    required this.label,
  });

  final String label;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 24),
        child: Column(
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: palette.secondarySoft,
                borderRadius: BorderRadius.circular(22),
              ),
              child: Icon(
                Icons.timeline_rounded,
                size: 34,
                color: palette.secondary,
              ),
            ),
            const SizedBox(height: 14),
            Text(
              'Nu exista inca date pentru $label',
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

class _LockedMeasurementType extends StatelessWidget {
  const _LockedMeasurementType({
    required this.type,
  });

  final MeasurementType type;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final icon = switch (type) {
      MeasurementType.weight => Icons.monitor_weight_rounded,
      MeasurementType.height => Icons.height_rounded,
      MeasurementType.headCircumference => Icons.face_rounded,
    };
    final label = switch (type) {
      MeasurementType.weight => 'Greutate',
      MeasurementType.height => 'Inaltime',
      MeasurementType.headCircumference => 'Circumferinta capului',
    };

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      decoration: BoxDecoration(
        color: palette.backgroundGradient.first,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Row(
        children: [
          Icon(icon, color: palette.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              label,
              style: TextStyle(
                fontWeight: FontWeight.w800,
                color: palette.textPrimary,
              ),
            ),
          ),
          Text(
            'Tip blocat',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: palette.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

class _MeasurementEditorSheet extends StatefulWidget {
  const _MeasurementEditorSheet({
    required this.child,
    required this.initialType,
    this.initialMeasurement,
    required this.onSubmitted,
  });

  final Child child;
  final MeasurementType initialType;
  final Measurement? initialMeasurement;
  final Future<void> Function({
    required MeasurementType type,
    required double baseValue,
    required DateTime date,
    String? notes,
  }) onSubmitted;

  @override
  State<_MeasurementEditorSheet> createState() =>
      _MeasurementEditorSheetState();
}

class _MeasurementEditorSheetState extends State<_MeasurementEditorSheet> {
  late MeasurementType _selectedType;
  late DateTime _selectedDate;
  final TextEditingController _valueController = TextEditingController();
  final TextEditingController _notesController = TextEditingController();
  String? _errorText;
  bool _saving = false;

  bool get _isEditing => widget.initialMeasurement != null;

  @override
  void initState() {
    super.initState();
    _selectedType = widget.initialMeasurement?.type ?? widget.initialType;
    _selectedDate = widget.initialMeasurement?.date ?? DateTime.now();
    _valueController.text = widget.initialMeasurement == null
        ? ''
        : _formatMeasurementValueFromBase(
            widget.initialMeasurement!.type,
            widget.initialMeasurement!.value,
            includeUnit: false,
          );
    _notesController.text = widget.initialMeasurement?.notes ?? '';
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
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _isEditing
                              ? 'Editeaza masuratoarea'
                              : 'Masuratoare noua',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w900,
                            color: palette.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Copil selectat: ${widget.child.name}',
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
                    icon:
                        Icon(Icons.close_rounded, color: palette.textSecondary),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              if (_isEditing)
                _LockedMeasurementType(type: _selectedType)
              else
                _MeasurementTypeSelector(
                  value: _selectedType,
                  onChanged: (value) => setState(() => _selectedType = value),
                ),
              const SizedBox(height: 16),
              _SheetLabel(
                  label: 'Valoare (${_unitLabelForType(_selectedType)})'),
              const SizedBox(height: 8),
              TextField(
                controller: _valueController,
                keyboardType:
                    const TextInputType.numberWithOptions(decimal: true),
                decoration: InputDecoration(
                  hintText: _placeholder(_selectedType),
                  errorText: _errorText,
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
                ),
              ),
              const SizedBox(height: 14),
              const _SheetLabel(label: 'Data'),
              const SizedBox(height: 8),
              InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: _saving ? null : _pickDate,
                child: Ink(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                  decoration: BoxDecoration(
                    color: palette.backgroundGradient.first,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: palette.surfaceBorder),
                  ),
                  child: Row(
                    children: [
                      Icon(Icons.calendar_month_rounded,
                          color: palette.primary),
                      const SizedBox(width: 10),
                      Text(
                        _sheetDate(_selectedDate),
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: palette.textPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 14),
              const _SheetLabel(label: 'Note'),
              const SizedBox(height: 8),
              TextField(
                controller: _notesController,
                minLines: 2,
                maxLines: 3,
                decoration: InputDecoration(
                  hintText: 'Optional',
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
                ),
              ),
              const SizedBox(height: 18),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: _saving ? null : _submit,
                  style: FilledButton.styleFrom(
                    backgroundColor: palette.primary,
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

  Future<void> _pickDate() async {
    final pickedDate = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: widget.child.birthDate,
      lastDate: DateTime.now(),
    );

    if (pickedDate != null) {
      setState(() => _selectedDate = pickedDate);
    }
  }

  Future<void> _submit() async {
    final rawValue = _valueController.text.trim().replaceAll(',', '.');
    final parsed = double.tryParse(rawValue);
    final today = DateUtils.dateOnly(DateTime.now());
    final birth = DateUtils.dateOnly(widget.child.birthDate);

    if (parsed == null || parsed <= 0) {
      setState(() => _errorText = 'Introdu o valoare valida.');
      return;
    }

    if (_selectedDate.isBefore(birth) || _selectedDate.isAfter(today)) {
      setState(() => _errorText = 'Data trebuie sa fie intre nastere si azi.');
      return;
    }

    setState(() {
      _saving = true;
      _errorText = null;
    });

    final baseValue = switch (_selectedType) {
      MeasurementType.weight => parsed * 1000,
      MeasurementType.height => parsed,
      MeasurementType.headCircumference => parsed,
    };

    await widget.onSubmitted(
      type: _selectedType,
      baseValue: baseValue,
      date: _selectedDate,
      notes: _notesController.text,
    );

    if (mounted) {
      Navigator.of(context).pop();
    }
  }

  String _placeholder(MeasurementType type) {
    return switch (type) {
      MeasurementType.weight => '8.12',
      MeasurementType.height => '69.5',
      MeasurementType.headCircumference => '44.2',
    };
  }

  String _sheetDate(DateTime date) {
    final month = switch (date.month) {
      1 => 'ianuarie',
      2 => 'februarie',
      3 => 'martie',
      4 => 'aprilie',
      5 => 'mai',
      6 => 'iunie',
      7 => 'iulie',
      8 => 'august',
      9 => 'septembrie',
      10 => 'octombrie',
      11 => 'noiembrie',
      _ => 'decembrie',
    };
    return '${date.day} $month ${date.year}';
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
