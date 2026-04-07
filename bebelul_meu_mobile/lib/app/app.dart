import 'package:bebelul_meu_mobile/app/app_controller.dart';
import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/storage/shared_preferences_key_value_store.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/backup/data/backup_service.dart';
import 'package:bebelul_meu_mobile/features/backup/data/google_drive_sync_service.dart';
import 'package:bebelul_meu_mobile/features/children/data/repositories/local_child_repository.dart';
import 'package:bebelul_meu_mobile/features/config/data/repositories/local_app_preferences_repository.dart';
import 'package:bebelul_meu_mobile/features/dashboard/data/repositories/local_dashboard_activity_repository.dart';
import 'package:bebelul_meu_mobile/features/development/data/repositories/local_development_repository.dart';
import 'package:bebelul_meu_mobile/features/diversification/data/repositories/local_diversification_repository.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_page.dart';
import 'package:bebelul_meu_mobile/features/formula/data/repositories/local_formula_repository.dart';
import 'package:bebelul_meu_mobile/features/measurements/data/repositories/local_measurement_repository.dart';
import 'package:bebelul_meu_mobile/features/temperature/data/repositories/local_temperature_repository.dart';
import 'package:bebelul_meu_mobile/features/teething/data/repositories/local_teething_repository.dart';
import 'package:bebelul_meu_mobile/features/treatments/data/repositories/local_treatment_repository.dart';
import 'package:bebelul_meu_mobile/features/useful_numbers/data/repositories/local_useful_number_repository.dart';
import 'package:bebelul_meu_mobile/features/vaccines/data/repositories/local_vaccine_repository.dart';
import 'package:flutter/material.dart';

class BebelulMeuApp extends StatefulWidget {
  const BebelulMeuApp({super.key});

  @override
  State<BebelulMeuApp> createState() => _BebelulMeuAppState();
}

class _BebelulMeuAppState extends State<BebelulMeuApp> {
  late final AppController _appController;
  AppThemeVariant _themeVariant = AppThemeVariant.softPastel;

  @override
  void initState() {
    super.initState();
    final store = SharedPreferencesKeyValueStore();
    final backupService = BackupService(store);
    _appController = AppController(
      childRepository: LocalChildRepository(store),
      backupService: backupService,
      googleDriveSyncService: GoogleDriveSyncService(backupService),
      appPreferencesRepository: LocalAppPreferencesRepository(store),
      dashboardActivityRepository: LocalDashboardActivityRepository(store),
      developmentRepository: LocalDevelopmentRepository(store),
      diversificationRepository: LocalDiversificationRepository(store),
      formulaRepository: LocalFormulaRepository(store),
      measurementRepository: LocalMeasurementRepository(store),
      temperatureRepository: LocalTemperatureRepository(store),
      teethingRepository: LocalTeethingRepository(store),
      treatmentRepository: LocalTreatmentRepository(store),
      usefulNumberRepository: LocalUsefulNumberRepository(store),
      vaccineRepository: LocalVaccineRepository(store),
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
      child: MaterialApp(
        title: 'Bebelul Meu Mobile',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.light(_themeVariant),
        home: DashboardPage(
          themeVariant: _themeVariant,
          onThemeToggle: _toggleTheme,
        ),
      ),
    );
  }

  void _toggleTheme() {
    setState(() {
      _themeVariant = switch (_themeVariant) {
        AppThemeVariant.softPastel => AppThemeVariant.oceanTriplet,
        AppThemeVariant.oceanTriplet => AppThemeVariant.softPastel,
      };
    });
  }
}
