import 'package:flutter/material.dart';

enum ChildSex {
  male,
  female,
}

class DashboardChildData {
  const DashboardChildData({
    required this.id,
    required this.name,
    required this.sex,
    required this.ageLabel,
    required this.diversificationStatus,
    required this.statusLine,
    required this.weightLine,
    required this.heightLine,
    required this.lastFeeding,
    required this.lastDiaper,
    required this.lastSleep,
    required this.isSleeping,
  });

  final String id;
  final String name;
  final ChildSex sex;
  final String ageLabel;
  final String diversificationStatus;
  final String statusLine;
  final String weightLine;
  final String heightLine;
  final String lastFeeding;
  final String lastDiaper;
  final String lastSleep;
  final bool isSleeping;
}

class QuickActionData {
  const QuickActionData({
    required this.kind,
    required this.title,
    required this.value,
    required this.icon,
    required this.colors,
    required this.borderColor,
    required this.foreground,
    this.isAlert = false,
    this.isLocked = false,
  });

  final QuickActionKind kind;
  final String title;
  final String value;
  final IconData icon;
  final List<Color> colors;
  final Color borderColor;
  final Color foreground;
  final bool isAlert;
  final bool isLocked;
}

enum QuickActionKind {
  feeding,
  diaper,
  sleep,
  temperature,
  medication,
  premium,
}

class ToolData {
  const ToolData({
    required this.title,
    required this.icon,
    required this.isPro,
  });

  final String title;
  final IconData icon;
  final bool isPro;
}

const dashboardChildren = [
  DashboardChildData(
    id: 'matei',
    name: 'Matei',
    sex: ChildSex.male,
    ageLabel: '8 luni',
    diversificationStatus: 'Prea mic',
    statusLine: '-',
    weightLine: '-',
    heightLine: '-',
    lastFeeding: '',
    lastDiaper: '',
    lastSleep: '',
    isSleeping: false,
  ),
  DashboardChildData(
    id: 'maria',
    name: 'Maria',
    sex: ChildSex.female,
    ageLabel: '1 an',
    diversificationStatus: 'Inceputa',
    statusLine: 'Somn de zi programat',
    weightLine: '8.90 kg',
    heightLine: '74 cm',
    lastFeeding: '00:42',
    lastDiaper: '01:20',
    lastSleep: 'Acum 33 min',
    isSleeping: true,
  ),
  DashboardChildData(
    id: 'luca',
    name: 'Luca',
    sex: ChildSex.male,
    ageLabel: '3 luni',
    diversificationStatus: 'Prea mic',
    statusLine: 'Urmatoarea masa in 20 min',
    weightLine: '5.75 kg',
    heightLine: '61 cm',
    lastFeeding: '02:10',
    lastDiaper: '00:56',
    lastSleep: 'Acum 1h 12m',
    isSleeping: false,
  ),
];

const dashboardTools = [
  ToolData(
    title: 'Vaccinări',
    icon: Icons.vaccines_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Măsurători',
    icon: Icons.straighten_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Diversificare',
    icon: Icons.eco_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Dentiție',
    icon: Icons.mood_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Tratamente',
    icon: Icons.medical_services_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Dezvoltare',
    icon: Icons.psychology_alt_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Rapoarte',
    icon: Icons.bar_chart_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Temperatură',
    icon: Icons.thermostat_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Somn',
    icon: Icons.alarm_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Istoric scutece',
    icon: Icons.event_note_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Hrănire',
    icon: Icons.local_drink_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Timeline',
    icon: Icons.timeline_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Medicamente',
    icon: Icons.medication_liquid_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Stoc scutece',
    icon: Icons.inventory_2_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Formula',
    icon: Icons.local_cafe_rounded,
    isPro: false,
  ),
  ToolData(
    title: 'Resurse',
    icon: Icons.article_rounded,
    isPro: false,
  ),
];
