import 'package:bebelul_meu_mobile/app/app_controller.dart';
import 'package:bebelul_meu_mobile/app/app_scope.dart';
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
import 'package:bebelul_meu_mobile/features/diaper_stock/domain/models/diaper_stock_item.dart';
import 'package:bebelul_meu_mobile/features/diaper_stock/presentation/diaper_stock_page.dart';
import 'package:bebelul_meu_mobile/features/diapers/presentation/diaper_history_page.dart';
import 'package:bebelul_meu_mobile/features/diversification/presentation/diversification_page.dart';
import 'package:bebelul_meu_mobile/features/feeding/presentation/feeding_page.dart';
import 'package:bebelul_meu_mobile/features/formula/presentation/formula_page.dart';
import 'package:bebelul_meu_mobile/features/measurements/domain/models/measurement.dart';
import 'package:bebelul_meu_mobile/features/measurements/presentation/measurements_page.dart';
import 'package:bebelul_meu_mobile/features/medicines/domain/models/medicine.dart';
import 'package:bebelul_meu_mobile/features/medicines/presentation/medicines_page.dart';
import 'package:bebelul_meu_mobile/features/reports/presentation/reports_page.dart';
import 'package:bebelul_meu_mobile/features/resources/presentation/resources_page.dart';
import 'package:bebelul_meu_mobile/features/sleep/presentation/sleep_page.dart';
import 'package:bebelul_meu_mobile/features/temperature/presentation/temperature_page.dart';
import 'package:bebelul_meu_mobile/features/teething/presentation/teething_page.dart';
import 'package:bebelul_meu_mobile/features/timeline/presentation/timeline_page.dart';
import 'package:bebelul_meu_mobile/features/treatments/presentation/treatments_page.dart';
import 'package:bebelul_meu_mobile/features/vaccines/presentation/vaccines_page.dart';
import 'package:flutter/material.dart';

class DashboardPage extends StatefulWidget {
  const DashboardPage({super.key});

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  bool _notificationBannerDismissed = false;
  bool _notificationsEnabled = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _refreshNotificationStatus();
    });
  }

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
              DashboardHeader(onProfileTap: _openSettings),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(18, 16, 18, 118),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 520),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          if (!_notificationsEnabled &&
                              !_notificationBannerDismissed) ...[
                            _NotificationPermissionBanner(
                              onEnable: () {
                                _requestNotifications(controller);
                              },
                              onDismiss: () {
                                setState(() {
                                  _notificationBannerDismissed = true;
                                });
                              },
                            ),
                            const SizedBox(height: 14),
                          ],
                          AnimatedSwitcher(
                            duration: const Duration(milliseconds: 220),
                            child: Column(
                              key: ValueKey('child-${selectedChild.id}'),
                              children: [
                                ChildSelectorStrip(
                                  children: children,
                                  selectedChild: selectedChild,
                                  onSelectChild: (childId) {
                                    _selectChild(controller, childId);
                                  },
                                  onAddChild: _openManageChildren,
                                  onToggleSleep: (childId) {
                                    _toggleSleepForChild(controller, childId);
                                  },
                                ),
                                const SizedBox(height: 14),
                                AngularChildInfoCard(
                                  child: selectedChild,
                                  isFemaleTheme: isFemaleTheme,
                                  onEditTap: _openManageChildren,
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 14),
                          TodaySummaryCard(
                            items: _buildTodaySummary(palette, selectedChild),
                          ),
                          const SizedBox(height: 22),
                          const SectionHeading(title: 'Ultimele activitati'),
                          const SizedBox(height: 12),
                          AnimatedSwitcher(
                            duration: const Duration(milliseconds: 220),
                            child: QuickActionsSection(
                              key: ValueKey('quick-${selectedChild.id}'),
                              cards: quickActions,
                              onActionTap: (action) => _handleQuickActionTap(
                                action,
                                selectedChild,
                                controller,
                              ),
                            ),
                          ),
                          const SizedBox(height: 22),
                          ResourcesCard(onTap: _openResources),
                          const SizedBox(height: 22),
                          const SectionHeading(title: 'Instrumente'),
                          const SizedBox(height: 12),
                          ToolGrid(onToolTap: _openTool),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              LandingFooterBar(
                medsAlert: _medicinesNeedAttention(controller),
                diapersAlert: _diapersNeedAttention(controller),
                formulaAlert: _formulaNeedsAttention(controller),
                onMedicinesTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const MedicinesPage(),
                  ),
                ),
                onDiapersTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const DiaperStockPage(),
                  ),
                ),
                onFormulaTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const FormulaPage(),
                  ),
                ),
                onHistoryTap: _openTimeline,
              ),
            ],
          ),
        ),
      ),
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

  Future<void> _selectChild(AppController controller, String childId) async {
    final exists = controller.children.any((child) => child.id == childId);
    if (!exists) {
      return;
    }
    await controller.selectActiveChild(childId);
  }

  Future<void> _refreshNotificationStatus() async {
    if (!mounted) {
      return;
    }
    final enabled = await AppScope.of(context).areNotificationsEnabled();
    if (!mounted) {
      return;
    }
    setState(() => _notificationsEnabled = enabled);
  }

  Future<void> _requestNotifications(AppController controller) async {
    final granted = await controller.requestNotificationPermission();
    await _refreshNotificationStatus();
    if (mounted) {
      _showSnackBar(
        granted
            ? 'Notificarile au fost activate.'
            : 'Permisiunea pentru notificari nu este activa.',
      );
    }
  }

  Future<void> _toggleSleepForChild(
    AppController controller,
    String childId,
  ) async {
    final exists = controller.children.any((child) => child.id == childId);
    if (!exists) {
      return;
    }
    if (controller.activeSleepForChild(childId) != null) {
      await controller.stopSleep(childId);
    } else {
      await controller.startSleep(childId);
    }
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

  List<TodaySummaryData> _buildTodaySummary(
    DashboardPalette palette,
    DashboardChildData child,
  ) {
    return [
      TodaySummaryData(
        title: 'Ultima hrănire',
        value: _withNowPrefix(child.lastFeeding, emptyLabel: 'Adaugă'),
        icon: Icons.local_drink_outlined,
        foreground: palette.primary,
        background: palette.primarySoft,
      ),
      TodaySummaryData(
        title: 'Ultimul scutec',
        value: _withNowPrefix(child.lastDiaper, emptyLabel: 'Schimbă'),
        icon: Icons.baby_changing_station_rounded,
        foreground: palette.tertiary,
        background: palette.tertiarySoft,
      ),
      TodaySummaryData(
        title: 'Somn',
        value: child.lastSleep.isEmpty ? 'Pornește' : child.lastSleep,
        icon: Icons.bedtime_rounded,
        foreground: palette.secondary,
        background: palette.secondarySoft,
      ),
    ];
  }

  String _withNowPrefix(String value, {required String emptyLabel}) {
    if (value.isEmpty) {
      return emptyLabel;
    }
    if (value == 'Acum') {
      return value;
    }
    return 'Acum $value';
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
    final nextDose = controller.nextTreatmentDoseForChild(child.id);

    final feedingOverdue = _isFeedingOverdue(latestFeeding);
    final diaperOverdue = _isDiaperOverdue(latestDiaper);
    final sleepOverdue = _isSleepOverdue(activeSleep, latestCompletedSleep);

    return [
      QuickActionData(
        kind: QuickActionKind.feeding,
        title: 'Hrănire',
        value: latestFeeding == null
            ? 'Adaugă'
            : _relativeElapsed(latestFeeding.occurredAt),
        icon: Icons.local_drink_outlined,
        colors: [palette.primarySoft, palette.surface],
        borderColor: palette.primarySoft,
        foreground: palette.primary,
        isAlert: feedingOverdue,
      ),
      QuickActionData(
        kind: QuickActionKind.diaper,
        title: 'Scutec',
        value: latestDiaper == null
            ? 'Schimbă'
            : _relativeElapsed(latestDiaper.occurredAt),
        icon: Icons.baby_changing_station_rounded,
        colors: [palette.primarySoft, palette.surface],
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
                ? 'Pornește'
                : _durationLabel(latestCompletedSleep.duration),
        icon: activeSleep != null
            ? Icons.bedtime_rounded
            : Icons.bedtime_outlined,
        colors: [palette.secondarySoft, palette.surface],
        borderColor: palette.secondarySoft,
        foreground: palette.secondary,
        isAlert: sleepOverdue,
      ),
      if (nextDose != null)
        QuickActionData(
          kind: QuickActionKind.medication,
          title: 'Medicament',
          value: _formatTimeUntilDose(nextDose.nextDoseTime),
          icon: Icons.medication_liquid_rounded,
          colors: [palette.secondarySoft, palette.surface],
          borderColor: palette.secondarySoft,
          foreground: palette.secondary,
          isAlert: nextDose.nextDoseTime.isBefore(
            DateTime.now().add(const Duration(minutes: 15)),
          ),
        ),
      QuickActionData(
        kind: QuickActionKind.temperature,
        title: 'Temperatură',
        value: 'Adaugă',
        icon: Icons.thermostat_rounded,
        colors: [palette.warningSoft, palette.surface],
        borderColor: palette.warningBorder,
        foreground: palette.danger,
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
              childId: child.id,
              childName: child.name,
              formulaLots: controller.formulaLots,
              activeFormulaLot: controller.activeFormulaLotForChild(child.id),
              leftBreastFlowRate: controller.preferences.leftBreastFlowRate,
              rightBreastFlowRate: controller.preferences.rightBreastFlowRate,
              onAssignFormulaLot: (formulaLotId) {
                return controller.assignFormulaLotToChild(
                  formulaLotId: formulaLotId,
                  childId: child.id,
                );
              },
              onSubmit: ({
                required FeedingType type,
                int? volumeMl,
                int? preparedVolumeMl,
                int? preparedPortions,
                String? formulaLotId,
                required bool consumeFromStock,
                int? leftBreastSeconds,
                int? rightBreastSeconds,
                String? notes,
              }) async {
                await controller.addFeeding(
                  childId: child.id,
                  type: type,
                  volumeMl: volumeMl,
                  preparedVolumeMl: preparedVolumeMl,
                  preparedPortions: preparedPortions,
                  formulaLotId: formulaLotId,
                  consumeFromStock: consumeFromStock,
                  leftBreastSeconds: leftBreastSeconds,
                  rightBreastSeconds: rightBreastSeconds,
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
              childId: child.id,
              childName: child.name,
              diaperStock: controller.diaperStockForChild(child.id),
              activeDiaperStock: controller.activeDiaperStockForChild(child.id),
              onAssignDiaperStock: (itemId) {
                return controller.assignDiaperStockToChild(
                  itemId: itemId,
                  childId: child.id,
                );
              },
              onSubmit: ({
                required DiaperChangeType type,
                String? diaperStockId,
                required bool consumeFromStock,
                String? notes,
              }) async {
                await controller.addDiaperChange(
                  childId: child.id,
                  type: type,
                  diaperStockId: diaperStockId,
                  consumeFromStock: consumeFromStock,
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
              medicine: _medicineForTreatment(
                controller,
                doseInfo.treatment.medicineName,
              ),
              nextDoseLabel: _formatTimeUntilDose(doseInfo.nextDoseTime),
              onSubmit: ({
                String? notes,
                required bool consumeFromStock,
              }) async {
                await controller.administerTreatmentDose(
                  treatment: doseInfo.treatment,
                  notes: notes,
                  consumeFromStock: consumeFromStock,
                );
              },
            );
          },
        );
        if (doseSaved == true && mounted) {
          _showSnackBar('Doza a fost salvata.');
        }
        break;
      case QuickActionKind.temperature:
        _openTemperature();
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

  Medicine? _medicineForTreatment(AppController controller, String name) {
    final normalizedName = name.trim().toLowerCase();
    for (final medicine in controller.medicines) {
      if (medicine.name.trim().toLowerCase() == normalizedName) {
        return medicine;
      }
    }
    return null;
  }

  bool _medicinesNeedAttention(AppController controller) {
    final now = DateTime.now();
    return controller.medicines.any((item) {
      final expiresSoon = item.daysUntilExpiry(now);
      return item.isLowStock() ||
          (expiresSoon != null && expiresSoon <= 3) ||
          item.status == MedicineStatus.expired;
    });
  }

  bool _diapersNeedAttention(AppController controller) {
    return controller.diaperStock.any(
      (item) => item.status() != DiaperStockStatus.ok,
    );
  }

  bool _formulaNeedsAttention(AppController controller) {
    return controller.formulaLots.any((item) {
      if (item.stockCount <= 0) {
        return true;
      }
      if (item.avgDailyUsage <= 0) {
        return false;
      }
      return item.stockCount / item.avgDailyUsage <= 5;
    });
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

  // Kept as a fallback launcher for QA while the footer mirrors Angular.
  // ignore: unused_element
  Future<void> _showQuickAddSheet(
    List<QuickActionData> actions,
    DashboardChildData child,
    AppController controller,
  ) async {
    final palette = context.dashboardPalette;
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Material(
              color: palette.surface,
              borderRadius: BorderRadius.circular(28),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(18, 14, 18, 18),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Adaugă rapid',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                        color: palette.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      child.name,
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        color: palette.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 14),
                    for (final action in actions)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: ListTile(
                          onTap: () {
                            Navigator.of(sheetContext).pop();
                            _handleQuickActionTap(action, child, controller);
                          },
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(18),
                            side: BorderSide(color: palette.surfaceBorder),
                          ),
                          leading: Icon(action.icon, color: action.foreground),
                          title: Text(
                            action.title,
                            style: TextStyle(
                              fontWeight: FontWeight.w900,
                              color: palette.textPrimary,
                            ),
                          ),
                          subtitle: const Text('Înregistrează'),
                          trailing: Icon(
                            Icons.chevron_right_rounded,
                            color: palette.textSecondary,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  void _openTool(ToolData tool) {
    switch (tool.title) {
      case 'Vaccinări':
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => const VaccinesPage(),
          ),
        );
        return;
      case 'Măsurători':
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => const MeasurementsPage(),
          ),
        );
        return;
      case 'Hrănire':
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
      case 'Dentiție':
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
        _openReports();
        return;
      case 'Temperatură':
        _openTemperature();
        return;
      case 'Tratamente':
        _openTreatments();
        return;
      case 'Istoric scutece':
        _openDiaperHistory();
        return;
      case 'Timeline':
        _openTimeline();
        return;
      case 'Medicamente':
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => const MedicinesPage(),
          ),
        );
        return;
      case 'Stoc scutece':
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => const DiaperStockPage(),
          ),
        );
        return;
      case 'Formula':
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => const FormulaPage(),
          ),
        );
        return;
      case 'Resurse':
        _openResources();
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

  void _openSleep() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const SleepPage(),
      ),
    );
  }

  void _openReports() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const ReportsPage(),
      ),
    );
  }

  void _openTimeline() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const TimelinePage(),
      ),
    );
  }

  void _openResources() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const ResourcesPage(),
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

  void _openSettings() {
    showAppProfileMenu(context);
  }

  void _openManageChildren() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const ManageChildrenPage(),
      ),
    );
  }
}

class _NotificationPermissionBanner extends StatelessWidget {
  const _NotificationPermissionBanner({
    required this.onEnable,
    required this.onDismiss,
  });

  final VoidCallback onEnable;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(22),
        gradient: LinearGradient(colors: palette.primaryGradient),
        boxShadow: [
          BoxShadow(
            color: palette.primary.withValues(alpha: 0.24),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(15),
            ),
            child: const Icon(
              Icons.notifications_active_rounded,
              color: Colors.white,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Activeaza notificarile',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 15,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Primeste remindere pentru alaptare, tratamente, vaccinuri si stocuri.',
                  style: TextStyle(
                    color: Colors.white70,
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    height: 1.25,
                  ),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    FilledButton(
                      onPressed: onEnable,
                      style: FilledButton.styleFrom(
                        backgroundColor: Colors.white,
                        foregroundColor: palette.primary,
                      ),
                      child: const Text('Activeaza'),
                    ),
                    TextButton(
                      onPressed: onDismiss,
                      style: TextButton.styleFrom(
                        foregroundColor: Colors.white,
                      ),
                      child: const Text('Mai tarziu'),
                    ),
                  ],
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: onDismiss,
            color: Colors.white,
            icon: const Icon(Icons.close_rounded),
          ),
        ],
      ),
    );
  }
}
