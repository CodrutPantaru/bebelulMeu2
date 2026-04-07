import 'package:bebelul_meu_mobile/app/app_controller.dart';
import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/features/config/presentation/config_page.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/children/presentation/manage_children_page.dart';
import 'package:bebelul_meu_mobile/features/children/domain/models/child.dart'
    as child_model;
import 'package:bebelul_meu_mobile/features/dashboard/domain/models/dashboard_activity.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_cards.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_data.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_quick_action_sheets.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:bebelul_meu_mobile/features/development/presentation/development_page.dart';
import 'package:bebelul_meu_mobile/features/diapers/presentation/diaper_history_page.dart';
import 'package:bebelul_meu_mobile/features/diversification/presentation/diversification_page.dart';
import 'package:bebelul_meu_mobile/features/feeding/presentation/feeding_page.dart';
import 'package:bebelul_meu_mobile/features/formula/presentation/formula_page.dart';
import 'package:bebelul_meu_mobile/features/measurements/domain/models/measurement.dart';
import 'package:bebelul_meu_mobile/features/measurements/presentation/measurements_page.dart';
import 'package:bebelul_meu_mobile/features/reports/presentation/reports_page.dart';
import 'package:bebelul_meu_mobile/features/sleep/presentation/sleep_page.dart';
import 'package:bebelul_meu_mobile/features/temperature/presentation/temperature_page.dart';
import 'package:bebelul_meu_mobile/features/teething/presentation/teething_page.dart';
import 'package:bebelul_meu_mobile/features/treatments/presentation/treatments_page.dart';
import 'package:bebelul_meu_mobile/features/useful_numbers/presentation/useful_numbers_page.dart';
import 'package:bebelul_meu_mobile/features/vaccines/presentation/vaccines_page.dart';
import 'package:flutter/material.dart';

class DashboardPage extends StatefulWidget {
  const DashboardPage({
    super.key,
    required this.themeVariant,
    required this.onThemeToggle,
  });

  final AppThemeVariant themeVariant;
  final VoidCallback onThemeToggle;

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;
    final children = _buildDashboardChildren(controller);
    final selectedChild =
        _resolveSelectedChild(controller.activeChildId, children);
    final quickActions = _buildQuickActions(
      palette,
      selectedChild,
      controller,
    );
    final isFemaleTheme = selectedChild.sex == ChildSex.female;

    return Scaffold(
      backgroundColor: Colors.transparent,
      body: DashboardBackground(
        isFemaleTheme: isFemaleTheme,
        child: SafeArea(
          bottom: false,
          child: Column(
            children: [
              DashboardHeader(
                themeVariant: widget.themeVariant,
                onThemeToggle: widget.onThemeToggle,
                onProfileTap: _openConfig,
              ),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(24, 18, 24, 120),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 1120),
                      child: LayoutBuilder(
                        builder: (context, constraints) {
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              _buildChildSelector(
                                children: children,
                                selectedChild: selectedChild,
                              ),
                              const SizedBox(height: 18),
                              AnimatedSwitcher(
                                duration: const Duration(milliseconds: 220),
                                child: ChildInfoCard(
                                  key: ValueKey(selectedChild.id),
                                  child: selectedChild,
                                  isFemaleTheme: isFemaleTheme,
                                  onEditTap: _openManageChildren,
                                ),
                              ),
                              const SizedBox(height: 20),
                              AnimatedSwitcher(
                                duration: const Duration(milliseconds: 220),
                                child: QuickActionsSection(
                                  key: ValueKey('quick-${selectedChild.id}'),
                                  cards: quickActions,
                                  onActionTap: (action) =>
                                      _handleQuickActionTap(
                                    action,
                                    selectedChild,
                                    controller,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 22),
                              ResourcesCard(onTap: _openUsefulNumbers),
                              const SizedBox(height: 24),
                              const SectionHeading(title: 'Instrumente'),
                              const SizedBox(height: 16),
                              ToolGrid(
                                onToolTap: _openTool,
                              ),
                            ],
                          );
                        },
                      ),
                    ),
                  ),
                ),
              ),
              BottomNavBar(
                onMedicationTap: _openTreatments,
                onDiapersTap: _openDiaperHistory,
                onFormulaTap: _openFormula,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildChildSelector({
    required List<DashboardChildData> children,
    required DashboardChildData selectedChild,
  }) {
    final controller = AppScope.of(context);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SelectedChildAvatar(
              child: selectedChild,
              onTap: () =>
                  _selectNextChild(controller, selectedChild.id, children),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.only(bottom: 4, right: 8),
                      child: Row(
                        children: children
                            .where((child) => child.id != selectedChild.id)
                            .map(
                              (child) => Padding(
                                padding: const EdgeInsets.only(right: 12),
                                child: SmallChildAvatar(
                                  child: child,
                                  onTap: () =>
                                      controller.selectActiveChild(child.id),
                                ),
                              ),
                            )
                            .toList(),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  AddChildButton(onTap: _openManageChildren),
                ],
              ),
            ),
          ],
        ),
      ],
    );
  }

  DashboardChildData _resolveSelectedChild(
    String? childId,
    List<DashboardChildData> children,
  ) {
    for (final child in children) {
      if (child.id == childId) {
        return child;
      }
    }

    return children.first;
  }

  void _selectNextChild(
    AppController controller,
    String currentChildId,
    List<DashboardChildData> children,
  ) {
    final currentIndex = children.indexWhere(
      (child) => child.id == currentChildId,
    );
    final nextIndex = (currentIndex + 1) % children.length;
    controller.selectActiveChild(children[nextIndex].id);
  }

  List<DashboardChildData> _buildDashboardChildren(AppController controller) {
    if (controller.children.isEmpty) {
      return dashboardChildren;
    }

    return controller.children.map((child) {
      final fallback = dashboardChildren.cast<DashboardChildData?>().firstWhere(
            (item) => item?.id == child.id,
            orElse: () => null,
          );
      final latestWeight = controller.latestMeasurementForChild(
        child.id,
        type: MeasurementType.weight,
      );
      final latestFeeding = controller.latestFeedingForChild(child.id);
      final latestDiaper = controller.latestDiaperChangeForChild(child.id);
      final activeSleep = controller.activeSleepForChild(child.id);
      final latestCompletedSleep = controller.latestCompletedSleepForChild(
        child.id,
      );

      return DashboardChildData(
        id: child.id,
        name: child.name,
        sex: child.sex == child_model.ChildSex.female
            ? ChildSex.female
            : ChildSex.male,
        ageLabel: _ageLabel(child.birthDate),
        diversificationStatus: _diversificationLabel(child.birthDate),
        statusLine: activeSleep != null
            ? 'Doarme de ${_relativeElapsed(activeSleep.startAt)}'
            : latestWeight == null
                ? (fallback?.statusLine ?? '-')
                : 'Ultima greutate: ${(latestWeight.value / 1000).toStringAsFixed(2)} kg',
        weightLine: latestWeight == null
            ? (fallback?.weightLine ?? '-')
            : '${(latestWeight.value / 1000).toStringAsFixed(2)} kg',
        heightLine: (() {
          final latestHeight = controller.latestMeasurementForChild(
            child.id,
            type: MeasurementType.height,
          );
          if (latestHeight == null) {
            return fallback?.heightLine ?? '-';
          }
          return '${latestHeight.value.toStringAsFixed(1).replaceFirst(RegExp(r'\.0$'), '')} cm';
        })(),
        lastFeeding: latestFeeding == null
            ? (fallback?.lastFeeding ?? '')
            : _relativeElapsed(latestFeeding.occurredAt),
        lastDiaper: latestDiaper == null
            ? (fallback?.lastDiaper ?? '')
            : _relativeElapsed(latestDiaper.occurredAt),
        lastSleep: activeSleep != null
            ? 'De ${_relativeElapsed(activeSleep.startAt)}'
            : latestCompletedSleep == null
                ? (fallback?.lastSleep ?? '')
                : _durationLabel(latestCompletedSleep.duration),
        isSleeping: activeSleep != null || (fallback?.isSleeping ?? false),
      );
    }).toList(growable: false);
  }

  String _ageLabel(DateTime birthDate) {
    final today = DateTime.now();
    final monthDelta =
        (today.year - birthDate.year) * 12 + today.month - birthDate.month;
    final safeMonths = monthDelta < 0 ? 0 : monthDelta;
    if (safeMonths < 12) {
      return '$safeMonths luni';
    }

    final years = safeMonths ~/ 12;
    return years == 1 ? '1 an' : '$years ani';
  }

  String _diversificationLabel(DateTime birthDate) {
    final today = DateTime.now();
    final monthDelta =
        (today.year - birthDate.year) * 12 + today.month - birthDate.month;
    if (monthDelta < 6) {
      return 'Prea mic';
    }
    if (monthDelta < 8) {
      return 'Poate incepe';
    }
    return 'Inceputa';
  }

  List<QuickActionData> _buildQuickActions(
    DashboardPalette palette,
    DashboardChildData child,
    AppController controller,
  ) {
    final latestFeeding = controller.latestFeedingForChild(child.id);
    final latestDiaper = controller.latestDiaperChangeForChild(child.id);
    final activeSleep = controller.activeSleepForChild(child.id);
    final latestCompletedSleep =
        controller.latestCompletedSleepForChild(child.id);
    final nextDoseInfo = controller.nextTreatmentDoseForChild(child.id);

    final feedingOverdue = _isFeedingOverdue(latestFeeding);
    final diaperOverdue = _isDiaperOverdue(latestDiaper);
    final sleepOverdue = _isSleepOverdue(activeSleep, latestCompletedSleep);
    final medicationOverdue = _isMedicationOverdue(nextDoseInfo);
    final hasMedication = nextDoseInfo != null;

    final medicationColors = hasMedication
        ? [palette.secondarySoft, Colors.white]
        : [palette.mutedSurface, Colors.white];
    final medicationBorder =
        hasMedication ? palette.secondarySoft : palette.mutedBorder;
    final medicationForeground =
        hasMedication ? palette.secondary : palette.mutedForeground;

    return [
      QuickActionData(
        kind: QuickActionKind.feeding,
        title: 'Hrana',
        value: latestFeeding == null
            ? 'Adauga'
            : _relativeElapsed(latestFeeding.occurredAt),
        icon: Icons.restaurant_rounded,
        colors: [palette.tertiarySoft, Colors.white],
        borderColor: palette.tertiarySoft,
        foreground: palette.tertiary,
        isAlert: feedingOverdue,
      ),
      QuickActionData(
        kind: QuickActionKind.diaper,
        title: 'Scutec',
        value: latestDiaper == null
            ? 'Schimba'
            : _relativeElapsed(latestDiaper.occurredAt),
        icon: Icons.baby_changing_station_rounded,
        colors: [palette.successSoft, Colors.white],
        borderColor: palette.successBorder,
        foreground: palette.success,
        isAlert: diaperOverdue,
      ),
      QuickActionData(
        kind: QuickActionKind.sleep,
        title: 'Somn',
        value: activeSleep != null
            ? 'De ${_relativeElapsed(activeSleep.startAt)}'
            : latestCompletedSleep == null
                ? 'Porneste'
                : _durationLabel(latestCompletedSleep.duration),
        icon: activeSleep != null
            ? Icons.bedtime_rounded
            : Icons.bedtime_outlined,
        colors: [palette.warningSoft, Colors.white],
        borderColor: palette.warningBorder,
        foreground: palette.warning,
        isAlert: sleepOverdue,
      ),
      QuickActionData(
        kind: QuickActionKind.medication,
        title: 'Med',
        value: nextDoseInfo == null
            ? 'Niciun trat.'
            : _formatTimeUntilDose(nextDoseInfo.nextDoseTime),
        icon: hasMedication
            ? Icons.medication_liquid_rounded
            : Icons.medication_outlined,
        colors: medicationColors,
        borderColor: medicationBorder,
        foreground: medicationForeground,
        isAlert: medicationOverdue,
      ),
    ];
  }

  Future<void> _handleQuickActionTap(
    QuickActionData action,
    DashboardChildData child,
    AppController controller,
  ) async {
    switch (action.kind) {
      case QuickActionKind.feeding:
        final feedingSaved = await showModalBottomSheet<bool>(
          context: context,
          isScrollControlled: true,
          backgroundColor: Colors.transparent,
          builder: (_) {
            return QuickFeedingSheet(
              childName: child.name,
              onSubmit: ({
                required FeedingType type,
                int? volumeMl,
                String? notes,
              }) async {
                await controller.addFeeding(
                  childId: child.id,
                  type: type,
                  volumeMl: volumeMl,
                  notes: notes,
                );
              },
            );
          },
        );
        if (feedingSaved == true && mounted) {
          _showSnackBar('Hranirea a fost salvata.');
        }
        break;
      case QuickActionKind.diaper:
        final diaperSaved = await showModalBottomSheet<bool>(
          context: context,
          isScrollControlled: true,
          backgroundColor: Colors.transparent,
          builder: (_) {
            return QuickDiaperSheet(
              childName: child.name,
              onSubmit: ({
                required DiaperChangeType type,
                String? notes,
              }) async {
                await controller.addDiaperChange(
                  childId: child.id,
                  type: type,
                  notes: notes,
                );
              },
            );
          },
        );
        if (diaperSaved == true && mounted) {
          _showSnackBar('Schimbarea de scutec a fost salvata.');
        }
        break;
      case QuickActionKind.sleep:
        if (controller.activeSleepForChild(child.id) != null) {
          await controller.stopSleep(child.id);
          if (mounted) {
            _showSnackBar('Sesiunea de somn a fost oprita.');
          }
        } else {
          await controller.startSleep(child.id);
          if (mounted) {
            _showSnackBar('Sesiunea de somn a fost pornita.');
          }
        }
        break;
      case QuickActionKind.medication:
        final doseInfo = controller.nextTreatmentDoseForChild(child.id);
        if (doseInfo == null) {
          _showSnackBar('Nu exista tratamente active pentru acest copil.');
          break;
        }

        final doseSaved = await showModalBottomSheet<bool>(
          context: context,
          isScrollControlled: true,
          backgroundColor: Colors.transparent,
          builder: (_) {
            return QuickDoseSheet(
              childName: child.name,
              treatment: doseInfo.treatment,
              nextDoseLabel: _formatTimeUntilDose(doseInfo.nextDoseTime),
              onSubmit: (notes) async {
                await controller.administerTreatmentDose(
                  treatment: doseInfo.treatment,
                  notes: notes,
                );
              },
            );
          },
        );
        if (doseSaved == true && mounted) {
          _showSnackBar('Doza a fost salvata.');
        }
        break;
      case QuickActionKind.premium:
        break;
    }
  }

  bool _isFeedingOverdue(FeedingEntry? latestFeeding) {
    if (latestFeeding == null) {
      return false;
    }

    final diffHours =
        DateTime.now().difference(latestFeeding.occurredAt).inMinutes / 60;
    return diffHours > 4;
  }

  bool _isDiaperOverdue(DiaperChangeEntry? latestDiaper) {
    if (latestDiaper == null) {
      return false;
    }

    final diffHours =
        DateTime.now().difference(latestDiaper.occurredAt).inMinutes / 60;
    return diffHours > 3;
  }

  bool _isSleepOverdue(
    SleepEntry? activeSleep,
    SleepEntry? latestCompletedSleep,
  ) {
    if (activeSleep != null) {
      return false;
    }

    final wakeTime = latestCompletedSleep?.endAt;
    if (wakeTime == null) {
      return false;
    }

    final diffHours = DateTime.now().difference(wakeTime).inMinutes / 60;
    return diffHours > 4;
  }

  bool _isMedicationOverdue(TreatmentDoseInfo? doseInfo) {
    if (doseInfo == null) {
      return false;
    }

    return !doseInfo.nextDoseTime.isAfter(DateTime.now());
  }

  String _formatTimeUntilDose(DateTime nextDoseTime) {
    final diff = nextDoseTime.difference(DateTime.now());
    if (diff.inMinutes <= 0) {
      return 'Acum!';
    }

    final hours = diff.inHours;
    final minutes = diff.inMinutes % 60;
    if (hours > 0) {
      return '${hours}h ${minutes}m';
    }

    return '${diff.inMinutes}m';
  }

  String _relativeElapsed(DateTime timestamp) {
    final delta = DateTime.now().difference(timestamp);
    if (delta.inMinutes < 1) {
      return 'Acum';
    }
    if (delta.inHours < 1) {
      return '${delta.inMinutes} min';
    }
    final minutes = delta.inMinutes % 60;
    if (minutes == 0) {
      return '${delta.inHours}h';
    }
    return '${delta.inHours}h ${minutes}m';
  }

  String _durationLabel(Duration duration) {
    if (duration.inMinutes < 60) {
      return '${duration.inMinutes} min';
    }
    final hours = duration.inHours;
    final minutes = duration.inMinutes % 60;
    if (minutes == 0) {
      return '$hours h';
    }
    return '$hours h $minutes m';
  }

  void _showSnackBar(String message) {
    final palette = context.dashboardPalette;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: palette.textPrimary,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  void _openTool(ToolData tool) {
    switch (tool.title) {
      case 'Vaccinari':
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => const VaccinesPage(),
          ),
        );
        return;
      case 'Masuratori':
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => const MeasurementsPage(),
          ),
        );
        return;
      case 'Hranire':
        _openFeeding();
        return;
      case 'Diversificare':
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => const DiversificationPage(),
          ),
        );
        return;
      case 'Somn':
        _openSleep();
        return;
      case 'Dentitie':
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => const TeethingPage(),
          ),
        );
        return;
      case 'Dezvoltare':
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => const DevelopmentPage(),
          ),
        );
        return;
      case 'Rapoarte':
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => const ReportsPage(),
          ),
        );
        return;
      case 'Temperatura':
        _openTemperature();
        return;
      case 'Tratamente':
        _openTreatments();
        return;
      case 'Istoric scutece':
        _openDiaperHistory();
        return;
    }
  }

  void _openTreatments() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const TreatmentsPage(),
      ),
    );
  }

  void _openDiaperHistory() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const DiaperHistoryPage(),
      ),
    );
  }

  void _openFeeding() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const FeedingPage(),
      ),
    );
  }

  void _openFormula() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const FormulaPage(),
      ),
    );
  }

  void _openSleep() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const SleepPage(),
      ),
    );
  }

  void _openTemperature() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const TemperaturePage(),
      ),
    );
  }

  void _openUsefulNumbers() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const UsefulNumbersPage(),
      ),
    );
  }

  void _openConfig() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const ConfigPage(),
      ),
    );
  }

  void _openManageChildren() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const ManageChildrenPage(),
      ),
    );
  }
}
