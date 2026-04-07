import 'package:bebelul_meu_mobile/features/temperature/domain/models/temperature_entry.dart';

final seedTemperatures = [
  TemperatureEntry(
    id: 'temp-1',
    childId: 'matei',
    valueCelsius: 36.8,
    occurredAt: DateTime(2026, 4, 5, 8, 30),
  ),
  TemperatureEntry(
    id: 'temp-2',
    childId: 'matei',
    valueCelsius: 37.7,
    occurredAt: DateTime(2026, 4, 6, 19, 10),
    notes: 'Usoara stare de agitatie.',
  ),
  TemperatureEntry(
    id: 'temp-3',
    childId: 'maria',
    valueCelsius: 37.1,
    occurredAt: DateTime(2026, 4, 4, 9, 0),
  ),
];
