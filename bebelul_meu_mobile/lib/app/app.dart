import 'package:bebelul_meu_mobile/app/app_controller.dart';
import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/notifications/app_notification_service.dart';
import 'package:bebelul_meu_mobile/core/storage/shared_preferences_key_value_store.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/auth/data/repositories/local_auth_repository.dart';
import 'package:bebelul_meu_mobile/features/auth/presentation/auth_page.dart';
import 'package:bebelul_meu_mobile/features/backup/data/backup_service.dart';
import 'package:bebelul_meu_mobile/features/backup/data/google_drive_sync_service.dart';
import 'package:bebelul_meu_mobile/features/backup/presentation/backup_page.dart';
import 'package:bebelul_meu_mobile/features/children/data/repositories/local_child_repository.dart';
import 'package:bebelul_meu_mobile/features/children/presentation/manage_children_page.dart';
import 'package:bebelul_meu_mobile/features/config/data/repositories/local_app_preferences_repository.dart';
import 'package:bebelul_meu_mobile/features/config/presentation/config_page.dart';
import 'package:bebelul_meu_mobile/features/dashboard/data/repositories/local_dashboard_activity_repository.dart';
import 'package:bebelul_meu_mobile/features/development/data/repositories/local_development_repository.dart';
import 'package:bebelul_meu_mobile/features/diaper_stock/data/repositories/local_diaper_stock_repository.dart';
import 'package:bebelul_meu_mobile/features/diversification/data/repositories/local_diversification_repository.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_page.dart';
import 'package:bebelul_meu_mobile/features/formula/data/repositories/local_formula_repository.dart';
import 'package:bebelul_meu_mobile/features/measurements/data/repositories/local_measurement_repository.dart';
import 'package:bebelul_meu_mobile/features/medicines/data/repositories/local_medicine_repository.dart';
import 'package:bebelul_meu_mobile/features/resources/presentation/resources_page.dart';
import 'package:bebelul_meu_mobile/features/settings/presentation/settings_hub_page.dart';
import 'package:bebelul_meu_mobile/features/settings/presentation/upgrade_page.dart';
import 'package:bebelul_meu_mobile/features/temperature/data/repositories/local_temperature_repository.dart';
import 'package:bebelul_meu_mobile/features/teething/data/repositories/local_teething_repository.dart';
import 'package:bebelul_meu_mobile/features/treatments/data/repositories/local_treatment_repository.dart';
import 'package:bebelul_meu_mobile/features/useful_numbers/data/repositories/local_useful_number_repository.dart';
import 'package:bebelul_meu_mobile/features/useful_numbers/presentation/useful_numbers_page.dart';
import 'package:bebelul_meu_mobile/features/vaccines/data/repositories/local_vaccine_repository.dart';
import 'package:flutter/material.dart';

class BebelulMeuApp extends StatefulWidget {
  const BebelulMeuApp({
    super.key,
    required this.notificationService,
  });

  final AppNotificationService notificationService;

  @override
  State<BebelulMeuApp> createState() => _BebelulMeuAppState();
}

class _BebelulMeuAppState extends State<BebelulMeuApp> {
  late final AppController _appController;

  @override
  void initState() {
    super.initState();
    final store = SharedPreferencesKeyValueStore();
    final backupService = BackupService(store);
    _appController = AppController(
      authRepository: LocalAuthRepository(store),
      childRepository: LocalChildRepository(store),
      backupService: backupService,
      googleDriveSyncService: GoogleDriveSyncService(backupService),
      appPreferencesRepository: LocalAppPreferencesRepository(store),
      dashboardActivityRepository: LocalDashboardActivityRepository(store),
      developmentRepository: LocalDevelopmentRepository(store),
      diaperStockRepository: LocalDiaperStockRepository(store),
      diversificationRepository: LocalDiversificationRepository(store),
      formulaRepository: LocalFormulaRepository(store),
      measurementRepository: LocalMeasurementRepository(store),
      medicineRepository: LocalMedicineRepository(store),
      temperatureRepository: LocalTemperatureRepository(store),
      teethingRepository: LocalTeethingRepository(store),
      treatmentRepository: LocalTreatmentRepository(store),
      usefulNumberRepository: LocalUsefulNumberRepository(store),
      vaccineRepository: LocalVaccineRepository(store),
      notificationService: widget.notificationService,
    );
    _appController.load();
  }

  @override
  void dispose() {
    _appController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AppScope(
      controller: _appController,
      child: AnimatedBuilder(
        animation: _appController,
        builder: (context, _) {
          final preferences = _appController.preferences;
          final variant = appThemeVariantFromStorageValue(
            preferences.themeVariant,
          );

          return MaterialApp(
            title: 'Bebelul Meu',
            debugShowCheckedModeBanner: false,
            theme: AppTheme.light(variant),
            darkTheme: AppTheme.dark(variant),
            themeMode: _themeModeFromPreference(preferences.themeMode),
            routes: {
              '/auth': (_) => const AuthPage(),
              '/settings': (_) => const SettingsHubPage(),
              '/config': (_) => const ConfigPage(),
              '/backup': (_) => BackupPage(onReload: _appController.load),
              '/upgrade': (_) => const UpgradePage(),
              '/useful-numbers': (_) => const UsefulNumbersPage(),
              '/resources': (_) => const ResourcesPage(),
              '/children': (_) => const ManageChildrenPage(),
            },
            home: const DashboardPage(),
          );
        },
      ),
    );
  }

  ThemeMode _themeModeFromPreference(String value) {
    return switch (value) {
      'light' => ThemeMode.light,
      'dark' => ThemeMode.dark,
      _ => ThemeMode.system,
    };
  }
}
