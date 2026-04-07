import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/development/domain/models/development_entry.dart';
import 'package:bebelul_meu_mobile/features/diversification/domain/models/diversification_entry.dart';
import 'package:bebelul_meu_mobile/features/measurements/domain/models/measurement.dart';
import 'package:flutter/material.dart';

class ReportsPage extends StatefulWidget {
  const ReportsPage({super.key});

  @override
  State<ReportsPage> createState() => _ReportsPageState();
}

class _ReportsPageState extends State<ReportsPage> {
  late DateTime _dateFrom;
  late DateTime _dateTo;

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    _dateTo = DateTime(now.year, now.month, now.day, 23, 59, 59);
    _dateFrom = _dateTo.subtract(const Duration(days: 30));
  }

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
    final childId = child?.id;
    final feedingEntries = childId == null
        ? const []
        : controller
            .feedingsForChild(childId)
            .where((item) => _isWithin(item.occurredAt))
            .toList(growable: false);
    final diaperEntries = childId == null
        ? const []
        : controller
            .diaperChangesForChild(childId)
            .where((item) => _isWithin(item.occurredAt))
            .toList(growable: false);
    final sleepEntries = childId == null
        ? const []
        : controller
            .sleepsForChild(childId)
            .where((item) => _isWithin(item.startAt))
            .toList(growable: false);
    final treatmentDoses = childId == null
        ? const []
        : controller.treatmentDoses
            .where((item) => item.childId == childId)
            .where((item) => _isWithin(DateTime.tryParse(item.takenAt)))
            .toList(growable: false);
    final vaccines = childId == null
        ? const []
        : controller
            .vaccinesForChild(childId)
            .where((item) => _isWithin(item.completedAt ?? item.dueDate))
            .toList(growable: false);
    final measurements = childId == null
        ? const <Measurement>[]
        : controller
            .measurementsForChild(childId)
            .where((item) => _isWithin(item.date))
            .toList(growable: false);
    final temperatures = childId == null
        ? const []
        : controller
            .temperaturesForChild(childId)
            .where((item) => _isWithin(item.occurredAt))
            .toList(growable: false);
    final foods = childId == null
        ? const <DiversificationFoodEntry>[]
        : controller
            .diversificationFoodsForChild(childId)
            .where((item) => _isWithin(item.introducedAt))
            .toList(growable: false);
    final devMilestones = childId == null
        ? const <ChildMilestoneEntry>[]
        : controller
            .milestonesForChild(childId)
            .where((item) => _isWithin(item.completedAt))
            .toList(growable: false);
    final teething = childId == null
        ? const []
        : controller
            .teethForChild(childId)
            .where((item) => item.isEmerged)
            .where((item) => _isWithin(item.emergedAt))
            .toList(growable: false);

    final latestMeasurements = _latestMeasurementsByType(measurements);
    final averageTemp = temperatures.isEmpty
        ? null
        : temperatures.fold<double>(0, (sum, item) => sum + item.valueCelsius) /
            temperatures.length;
    final maxTemp = temperatures.isEmpty
        ? null
        : temperatures
            .map((item) => item.valueCelsius)
            .reduce((left, right) => left > right ? left : right);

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
                title: 'Rapoarte',
                subtitle: child == null
                    ? 'Niciun copil selectat'
                    : 'Rezumat pentru ${child.name}',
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
                          _DateCard(
                            from: _dateFrom,
                            to: _dateTo,
                            onChangeFrom: () => _pickDate(isFrom: true),
                            onChangeTo: () => _pickDate(isFrom: false),
                          ),
                          const SizedBox(height: 18),
                          Wrap(
                            spacing: 12,
                            runSpacing: 12,
                            children: [
                              _StatCard(
                                title: 'Hraniri',
                                value: '${feedingEntries.length}',
                                caption: _feedingBreakdown(feedingEntries),
                                icon: Icons.restaurant_rounded,
                                accent: palette.primary,
                                soft: palette.primarySoft,
                              ),
                              _StatCard(
                                title: 'Scutece',
                                value: '${diaperEntries.length}',
                                caption: _diaperBreakdown(diaperEntries),
                                icon: Icons.baby_changing_station_rounded,
                                accent: palette.success,
                                soft: palette.successSoft,
                              ),
                              _StatCard(
                                title: 'Somn',
                                value:
                                    '${_sleepHours(sleepEntries).toStringAsFixed(1)} h',
                                caption: '${sleepEntries.length} sesiuni',
                                icon: Icons.bedtime_rounded,
                                accent: palette.warning,
                                soft: palette.warningSoft,
                              ),
                            ],
                          ),
                          const SizedBox(height: 18),
                          _Section(
                            title: 'Medical',
                            subtitle: 'Tratamente, vaccinuri si temperatura',
                            child: Column(
                              children: [
                                _RowItem(
                                  label: 'Doze administrate',
                                  value: '${treatmentDoses.length}',
                                ),
                                _RowItem(
                                  label: 'Vaccinuri facute / planificate',
                                  value:
                                      '${vaccines.where((item) => item.isDone).length} / ${vaccines.length}',
                                ),
                                _RowItem(
                                  label: 'Temperaturi',
                                  value: temperatures.isEmpty
                                      ? '0'
                                      : '${temperatures.length} • medie ${averageTemp!.toStringAsFixed(1)}°C • max ${maxTemp!.toStringAsFixed(1)}°C',
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 18),
                          _Section(
                            title: 'Crestere & dezvoltare',
                            subtitle:
                                'Masuratori, diversificare, milestones, dentitie',
                            child: Column(
                              children: [
                                _RowItem(
                                  label: 'Masuratori',
                                  value: latestMeasurements.isEmpty
                                      ? '0'
                                      : latestMeasurements
                                          .map((item) => item.$2)
                                          .join(' • '),
                                ),
                                _RowItem(
                                  label: 'Diversificare',
                                  value:
                                      '${foods.length} alimente • ${foods.where((item) => item.liked).length} acceptate • ${foods.where((item) => item.rejected).length} respinse',
                                ),
                                _RowItem(
                                  label: 'Repere dezvoltare',
                                  value: '${devMilestones.length} completate',
                                ),
                                _RowItem(
                                  label: 'Dinti erupti',
                                  value: '${teething.length} confirmati',
                                  isLast: true,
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
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _pickDate({required bool isFrom}) async {
    final initial = isFrom ? _dateFrom : _dateTo;
    final picked = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime.now().subtract(const Duration(days: 3650)),
      lastDate: DateTime.now().add(const Duration(days: 365)),
    );
    if (picked == null) return;
    setState(() {
      if (isFrom) {
        _dateFrom = DateTime(picked.year, picked.month, picked.day);
      } else {
        _dateTo = DateTime(picked.year, picked.month, picked.day, 23, 59, 59);
      }
      if (_dateFrom.isAfter(_dateTo)) {
        final temp = _dateFrom;
        _dateFrom = DateTime(_dateTo.year, _dateTo.month, _dateTo.day);
        _dateTo = DateTime(temp.year, temp.month, temp.day, 23, 59, 59);
      }
    });
  }

  bool _isWithin(DateTime? value) {
    if (value == null) return false;
    return !value.isBefore(_dateFrom) && !value.isAfter(_dateTo);
  }

  List<(MeasurementType, String)> _latestMeasurementsByType(
    List<Measurement> items,
  ) {
    final seen = <MeasurementType>{};
    final output = <(MeasurementType, String)>[];
    for (final item in items) {
      if (seen.contains(item.type)) continue;
      seen.add(item.type);
      final label = switch (item.type) {
        MeasurementType.weight =>
          'Greutate ${(item.value / 1000).toStringAsFixed(2)} kg',
        MeasurementType.height =>
          'Inaltime ${item.value.toStringAsFixed(0)} cm',
        MeasurementType.headCircumference =>
          'Cap ${item.value.toStringAsFixed(1)} cm',
      };
      output.add((item.type, label));
    }
    return output;
  }

  String _feedingBreakdown(List<dynamic> items) {
    var breast = 0;
    var pumped = 0;
    var formula = 0;
    for (final item in items) {
      switch (item.type.name) {
        case 'breastmilk':
          breast += 1;
        case 'pumped':
          pumped += 1;
        case 'formula':
          formula += 1;
      }
    }
    return 'san $breast • muls $pumped • formula $formula';
  }

  String _diaperBreakdown(List<dynamic> items) {
    var wet = 0;
    var poop = 0;
    for (final item in items) {
      switch (item.type.name) {
        case 'wet':
          wet += 1;
        case 'poop':
          poop += 1;
        default:
          wet += 1;
      }
    }
    return 'ud $wet • murdar $poop';
  }

  double _sleepHours(List<dynamic> items) {
    var minutes = 0;
    for (final item in items) {
      minutes += item.duration.inMinutes as int;
    }
    return minutes / 60;
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.title, required this.subtitle});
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
                Text(title,
                    style: TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary)),
                Text(subtitle,
                    style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: palette.textSecondary)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _DateCard extends StatelessWidget {
  const _DateCard({
    required this.from,
    required this.to,
    required this.onChangeFrom,
    required this.onChangeTo,
  });
  final DateTime from;
  final DateTime to;
  final VoidCallback onChangeFrom;
  final VoidCallback onChangeTo;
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
          Text('Interval raport',
              style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: palette.textPrimary)),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                  child: _DateButton(
                      label: 'De la', value: from, onTap: onChangeFrom)),
              const SizedBox(width: 12),
              Expanded(
                  child: _DateButton(
                      label: 'Pana la', value: to, onTap: onChangeTo)),
            ],
          ),
        ],
      ),
    );
  }
}

class _DateButton extends StatelessWidget {
  const _DateButton({
    required this.label,
    required this.value,
    required this.onTap,
  });
  final String label;
  final DateTime value;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Ink(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        decoration: BoxDecoration(
          color: palette.backgroundGradient.first,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: palette.surfaceBorder),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label,
                style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w900,
                    color: palette.textSecondary)),
            const SizedBox(height: 4),
            Text(_dateLabel(value),
                style: TextStyle(
                    fontWeight: FontWeight.w800, color: palette.textPrimary)),
          ],
        ),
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
                  color: soft, borderRadius: BorderRadius.circular(14)),
              child: Icon(icon, color: accent),
            ),
            const SizedBox(height: 12),
            Text(value,
                style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary)),
            Text(title,
                style: TextStyle(
                    fontWeight: FontWeight.w800, color: palette.textPrimary)),
            Text(caption,
                style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: palette.textSecondary)),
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
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title,
              style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: palette.textPrimary)),
          Text(subtitle,
              style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: palette.textSecondary)),
          const SizedBox(height: 16),
          child,
        ],
      ),
    );
  }
}

class _RowItem extends StatelessWidget {
  const _RowItem({
    required this.label,
    required this.value,
    this.isLast = false,
  });
  final String label;
  final String value;
  final bool isLast;
  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: EdgeInsets.only(bottom: isLast ? 0 : 12),
      margin: EdgeInsets.only(bottom: isLast ? 0 : 12),
      decoration: BoxDecoration(
        border: isLast
            ? null
            : Border(bottom: BorderSide(color: palette.surfaceBorder)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Text(label,
                style: TextStyle(
                    fontWeight: FontWeight.w700, color: palette.textSecondary)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(value,
                textAlign: TextAlign.right,
                style: TextStyle(
                    fontWeight: FontWeight.w800, color: palette.textPrimary)),
          ),
        ],
      ),
    );
  }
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
