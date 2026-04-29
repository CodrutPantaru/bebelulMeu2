import 'package:bebelul_meu_mobile/app/app_controller.dart';
import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/domain/models/dashboard_activity.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:bebelul_meu_mobile/features/development/domain/models/development_entry.dart';
import 'package:bebelul_meu_mobile/features/measurements/domain/models/measurement.dart';
import 'package:bebelul_meu_mobile/features/teething/domain/models/tooth_entry.dart';
import 'package:flutter/material.dart';

class TimelinePage extends StatefulWidget {
  const TimelinePage({super.key});

  @override
  State<TimelinePage> createState() => _TimelinePageState();
}

class _TimelinePageState extends State<TimelinePage> {
  String _filter = 'all';

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;
    final child = controller.activeChild;
    final events = child == null
        ? const <_TimelineEvent>[]
        : _buildEvents(controller, child.id);
    final filtered = _filter == 'all'
        ? events
        : events
            .where((event) => event.kind == _filter)
            .toList(growable: false);

    return FeaturePageScaffold(
      title: 'Timeline',
      subtitle: child == null
          ? 'Selecteaza un copil pentru istoric.'
          : 'Istoric consolidat pentru ${child.name}.',
      maxWidth: 760,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _TimelineHero(events: events),
          const SizedBox(height: 16),
          _FilterChips(
            value: _filter,
            onChanged: (value) => setState(() => _filter = value),
          ),
          const SizedBox(height: 18),
          if (filtered.isEmpty)
            const _EmptyTimeline()
          else
            Container(
              decoration: BoxDecoration(
                color: palette.surface,
                borderRadius: BorderRadius.circular(28),
                border: Border.all(color: palette.surfaceBorder),
              ),
              child: Column(
                children: [
                  for (var index = 0; index < filtered.length; index++)
                    _TimelineTile(
                      event: filtered[index],
                      isLast: index == filtered.length - 1,
                    ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  List<_TimelineEvent> _buildEvents(AppController controller, String childId) {
    final events = <_TimelineEvent>[];

    for (final entry in controller.feedingsForChild(childId)) {
      events.add(
        _TimelineEvent(
          kind: 'feeding',
          title: 'Hranire',
          subtitle:
              '${entry.type.name}${entry.volumeMl == null ? '' : ' - ${entry.volumeMl} ml'}',
          timestamp: entry.occurredAt,
          icon: Icons.local_drink_rounded,
        ),
      );
    }
    for (final entry in controller.diaperChangesForChild(childId)) {
      events.add(
        _TimelineEvent(
          kind: 'diaper',
          title: 'Scutec',
          subtitle: _diaperLabel(entry.type),
          timestamp: entry.occurredAt,
          icon: Icons.baby_changing_station_rounded,
        ),
      );
    }
    for (final entry in controller.sleepsForChild(childId)) {
      events.add(
        _TimelineEvent(
          kind: 'sleep',
          title: entry.isActive ? 'Somn activ' : 'Somn',
          subtitle: _durationLabel(entry.duration),
          timestamp: entry.startAt,
          icon: Icons.bedtime_rounded,
        ),
      );
    }
    for (final entry in controller.temperaturesForChild(childId)) {
      events.add(
        _TimelineEvent(
          kind: 'temperature',
          title: 'Temperatura',
          subtitle: '${entry.valueCelsius.toStringAsFixed(1)} C',
          timestamp: entry.occurredAt,
          icon: Icons.thermostat_rounded,
        ),
      );
    }
    for (final entry in controller.measurementsForChild(childId)) {
      events.add(
        _TimelineEvent(
          kind: 'measurement',
          title: _measurementLabel(entry.type),
          subtitle: _measurementValue(entry),
          timestamp: entry.date,
          icon: Icons.straighten_rounded,
        ),
      );
    }
    for (final entry in controller.vaccinesForChild(childId)) {
      events.add(
        _TimelineEvent(
          kind: 'vaccine',
          title: entry.isDone ? 'Vaccin efectuat' : 'Vaccin planificat',
          subtitle: entry.name,
          timestamp: entry.completedAt ?? entry.dueDate,
          icon: Icons.vaccines_rounded,
        ),
      );
    }
    for (final treatment in controller.treatmentsForChild(childId)) {
      events.add(
        _TimelineEvent(
          kind: 'treatment',
          title: 'Tratament',
          subtitle: '${treatment.medicineName} - ${treatment.dosage}',
          timestamp: DateTime.tryParse(treatment.startDate) ?? DateTime.now(),
          icon: Icons.medical_services_rounded,
        ),
      );
    }
    for (final dose in controller.treatmentDoses
        .where((item) => item.childId == childId)
        .toList(growable: false)) {
      events.add(
        _TimelineEvent(
          kind: 'treatment',
          title: dose.skipped ? 'Doza sarita' : 'Doza administrata',
          subtitle: dose.dosage,
          timestamp: DateTime.tryParse(dose.takenAt) ?? DateTime.now(),
          icon: Icons.medication_liquid_rounded,
        ),
      );
    }
    for (final tooth in controller.teethForChild(childId)) {
      if (!tooth.isEmerged) {
        continue;
      }
      final def = primaryTeeth.firstWhere(
        (item) => item.id == tooth.toothId,
        orElse: () => primaryTeeth.first,
      );
      events.add(
        _TimelineEvent(
          kind: 'teething',
          title: 'Dinte erupt',
          subtitle: def.name,
          timestamp: tooth.emergedAt ?? tooth.createdAt,
          icon: Icons.mood_rounded,
        ),
      );
    }
    for (final food in controller.diversificationFoodsForChild(childId)) {
      events.add(
        _TimelineEvent(
          kind: 'food',
          title: 'Aliment introdus',
          subtitle: '${food.name} - ${food.category}',
          timestamp: food.introducedAt,
          icon: Icons.eco_rounded,
        ),
      );
    }
    for (final milestone in controller.milestonesForChild(childId)) {
      if (!milestone.isCompleted) {
        continue;
      }
      final definition = developmentMilestones.firstWhere(
        (item) => item.id == milestone.milestoneId,
        orElse: () => developmentMilestones.first,
      );
      events.add(
        _TimelineEvent(
          kind: 'development',
          title: 'Reper atins',
          subtitle: definition.title,
          timestamp: milestone.completedAt ?? milestone.lastModified,
          icon: Icons.psychology_alt_rounded,
        ),
      );
    }

    events.sort((left, right) => right.timestamp.compareTo(left.timestamp));
    return events;
  }

  String _diaperLabel(DiaperChangeType type) {
    return switch (type) {
      DiaperChangeType.wet => 'Umed',
      DiaperChangeType.poop => 'Murdar',
      DiaperChangeType.dry => 'Uscat',
    };
  }

  String _measurementLabel(MeasurementType type) {
    return switch (type) {
      MeasurementType.weight => 'Greutate',
      MeasurementType.height => 'Inaltime',
      MeasurementType.headCircumference => 'Circumferinta cap',
    };
  }

  String _measurementValue(Measurement entry) {
    return switch (entry.type) {
      MeasurementType.weight => '${(entry.value / 1000).toStringAsFixed(2)} kg',
      MeasurementType.height => '${entry.value.toStringAsFixed(1)} cm',
      MeasurementType.headCircumference =>
        '${entry.value.toStringAsFixed(1)} cm',
    };
  }

  String _durationLabel(Duration duration) {
    if (duration.inMinutes < 60) {
      return '${duration.inMinutes} min';
    }
    return '${duration.inHours}h ${duration.inMinutes % 60}m';
  }
}

class _TimelineEvent {
  const _TimelineEvent({
    required this.kind,
    required this.title,
    required this.subtitle,
    required this.timestamp,
    required this.icon,
  });

  final String kind;
  final String title;
  final String subtitle;
  final DateTime timestamp;
  final IconData icon;
}

class _TimelineHero extends StatelessWidget {
  const _TimelineHero({required this.events});

  final List<_TimelineEvent> events;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final today = DateTime.now();
    final todayCount = events
        .where((event) =>
            event.timestamp.year == today.year &&
            event.timestamp.month == today.month &&
            event.timestamp.day == today.day)
        .length;

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(28),
        gradient:
            LinearGradient(colors: [palette.primarySoft, palette.surface]),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Row(
        children: [
          Icon(Icons.timeline_rounded, color: palette.primary, size: 34),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${events.length} evenimente',
                  style: TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w900,
                    color: palette.textPrimary,
                  ),
                ),
                Text(
                  '$todayCount evenimente astazi',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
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

class _FilterChips extends StatelessWidget {
  const _FilterChips({
    required this.value,
    required this.onChanged,
  });

  final String value;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    final filters = const {
      'all': 'Toate',
      'feeding': 'Hranire',
      'diaper': 'Scutece',
      'sleep': 'Somn',
      'vaccine': 'Vaccinuri',
      'treatment': 'Tratamente',
      'measurement': 'Masuratori',
    };
    final palette = context.dashboardPalette;

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          for (final entry in filters.entries) ...[
            ChoiceChip(
              label: Text(entry.value),
              selected: value == entry.key,
              onSelected: (_) => onChanged(entry.key),
              selectedColor: palette.primarySoft,
            ),
            const SizedBox(width: 8),
          ],
        ],
      ),
    );
  }
}

class _TimelineTile extends StatelessWidget {
  const _TimelineTile({
    required this.event,
    required this.isLast,
  });

  final _TimelineEvent event;
  final bool isLast;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Padding(
      padding: EdgeInsets.fromLTRB(16, 14, 16, isLast ? 14 : 0),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Column(
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: palette.primarySoft,
                  shape: BoxShape.circle,
                ),
                child: Icon(event.icon, color: palette.primary, size: 21),
              ),
              if (!isLast)
                Container(
                  width: 2,
                  height: 46,
                  color: palette.surfaceBorder,
                ),
            ],
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(top: 2),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    event.title,
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w900,
                      color: palette.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    event.subtitle,
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: palette.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    _formatDateTime(event.timestamp),
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: palette.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _EmptyTimeline extends StatelessWidget {
  const _EmptyTimeline();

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
        'Nu exista evenimente pentru filtrul ales.',
        textAlign: TextAlign.center,
        style: TextStyle(
          fontWeight: FontWeight.w700,
          color: palette.textSecondary,
        ),
      ),
    );
  }
}

String _formatDateTime(DateTime value) {
  return '${value.day.toString().padLeft(2, '0')}/${value.month.toString().padLeft(2, '0')}/${value.year} ${value.hour.toString().padLeft(2, '0')}:${value.minute.toString().padLeft(2, '0')}';
}
