import 'package:bebelul_meu_mobile/core/notifications/app_notification_service.dart';
import 'package:bebelul_meu_mobile/features/children/domain/models/child.dart';
import 'package:bebelul_meu_mobile/features/children/domain/repositories/child_repository.dart';
import 'package:bebelul_meu_mobile/features/auth/domain/models/auth_session.dart';
import 'package:bebelul_meu_mobile/features/auth/domain/repositories/auth_repository.dart';
import 'package:bebelul_meu_mobile/features/backup/data/backup_service.dart';
import 'package:bebelul_meu_mobile/features/backup/data/google_drive_sync_service.dart';
import 'package:bebelul_meu_mobile/features/config/domain/models/app_preferences.dart';
import 'package:bebelul_meu_mobile/features/config/domain/repositories/app_preferences_repository.dart';
import 'package:bebelul_meu_mobile/features/dashboard/domain/models/dashboard_activity.dart';
import 'package:bebelul_meu_mobile/features/dashboard/domain/repositories/dashboard_activity_repository.dart';
import 'package:bebelul_meu_mobile/features/development/domain/models/development_entry.dart';
import 'package:bebelul_meu_mobile/features/development/domain/repositories/development_repository.dart';
import 'package:bebelul_meu_mobile/features/diaper_stock/domain/models/diaper_stock_item.dart';
import 'package:bebelul_meu_mobile/features/diaper_stock/domain/repositories/diaper_stock_repository.dart';
import 'package:bebelul_meu_mobile/features/diversification/data/seed/seed_diversification.dart';
import 'package:bebelul_meu_mobile/features/diversification/domain/models/diversification_entry.dart';
import 'package:bebelul_meu_mobile/features/diversification/domain/repositories/diversification_repository.dart';
import 'package:bebelul_meu_mobile/features/formula/data/seed/seed_formula_lots.dart';
import 'package:bebelul_meu_mobile/features/formula/domain/models/formula_lot.dart';
import 'package:bebelul_meu_mobile/features/formula/domain/repositories/formula_repository.dart';
import 'package:bebelul_meu_mobile/features/measurements/domain/models/measurement.dart';
import 'package:bebelul_meu_mobile/features/measurements/domain/repositories/measurement_repository.dart';
import 'package:bebelul_meu_mobile/features/medicines/domain/models/medicine.dart';
import 'package:bebelul_meu_mobile/features/medicines/domain/repositories/medicine_repository.dart';
import 'package:bebelul_meu_mobile/features/temperature/domain/models/temperature_entry.dart';
import 'package:bebelul_meu_mobile/features/temperature/domain/repositories/temperature_repository.dart';
import 'package:bebelul_meu_mobile/features/teething/data/seed/seed_teething.dart';
import 'package:bebelul_meu_mobile/features/teething/domain/models/tooth_entry.dart';
import 'package:bebelul_meu_mobile/features/teething/domain/repositories/teething_repository.dart';
import 'package:bebelul_meu_mobile/features/treatments/domain/models/treatment.dart';
import 'package:bebelul_meu_mobile/features/treatments/domain/repositories/treatment_repository.dart';
import 'package:bebelul_meu_mobile/features/useful_numbers/data/seed/default_useful_numbers.dart';
import 'package:bebelul_meu_mobile/features/useful_numbers/domain/models/useful_number.dart';
import 'package:bebelul_meu_mobile/features/useful_numbers/domain/repositories/useful_number_repository.dart';
import 'package:bebelul_meu_mobile/features/vaccines/data/seed/seed_vaccines.dart';
import 'package:bebelul_meu_mobile/features/vaccines/domain/models/vaccine_entry.dart';
import 'package:bebelul_meu_mobile/features/vaccines/domain/repositories/vaccine_repository.dart';
import 'package:flutter/foundation.dart';

class AppController extends ChangeNotifier {
  AppController({
    required AuthRepository authRepository,
    required ChildRepository childRepository,
    required BackupService backupService,
    required GoogleDriveSyncService googleDriveSyncService,
    required AppPreferencesRepository appPreferencesRepository,
    required DashboardActivityRepository dashboardActivityRepository,
    required DevelopmentRepository developmentRepository,
    required DiaperStockRepository diaperStockRepository,
    required DiversificationRepository diversificationRepository,
    required FormulaRepository formulaRepository,
    required MeasurementRepository measurementRepository,
    required MedicineRepository medicineRepository,
    required TemperatureRepository temperatureRepository,
    required TeethingRepository teethingRepository,
    required TreatmentRepository treatmentRepository,
    required UsefulNumberRepository usefulNumberRepository,
    required VaccineRepository vaccineRepository,
    required AppNotificationService notificationService,
  })  : _authRepository = authRepository,
        _childRepository = childRepository,
        _backupService = backupService,
        _googleDriveSyncService = googleDriveSyncService,
        _appPreferencesRepository = appPreferencesRepository,
        _dashboardActivityRepository = dashboardActivityRepository,
        _developmentRepository = developmentRepository,
        _diaperStockRepository = diaperStockRepository,
        _diversificationRepository = diversificationRepository,
        _formulaRepository = formulaRepository,
        _measurementRepository = measurementRepository,
        _medicineRepository = medicineRepository,
        _temperatureRepository = temperatureRepository,
        _teethingRepository = teethingRepository,
        _treatmentRepository = treatmentRepository,
        _usefulNumberRepository = usefulNumberRepository,
        _vaccineRepository = vaccineRepository,
        _notificationService = notificationService;

  final AuthRepository _authRepository;
  final ChildRepository _childRepository;
  final BackupService _backupService;
  final GoogleDriveSyncService _googleDriveSyncService;
  final AppPreferencesRepository _appPreferencesRepository;
  final DashboardActivityRepository _dashboardActivityRepository;
  final DevelopmentRepository _developmentRepository;
  final DiaperStockRepository _diaperStockRepository;
  final DiversificationRepository _diversificationRepository;
  final FormulaRepository _formulaRepository;
  final MeasurementRepository _measurementRepository;
  final MedicineRepository _medicineRepository;
  final TemperatureRepository _temperatureRepository;
  final TeethingRepository _teethingRepository;
  final TreatmentRepository _treatmentRepository;
  final UsefulNumberRepository _usefulNumberRepository;
  final VaccineRepository _vaccineRepository;
  final AppNotificationService _notificationService;

  bool _isReady = false;
  bool _isLoading = false;
  List<Child> _children = const [];
  List<FeedingEntry> _feedings = const [];
  List<DiaperChangeEntry> _diaperChanges = const [];
  List<DiaperStockItem> _diaperStock = const [];
  List<ChildMilestoneEntry> _developmentMilestones = const [];
  List<DiversificationFoodEntry> _diversificationFoods = const [];
  List<DiversificationRecord> _diversificationRecords = const [];
  List<FormulaLot> _formulaLots = const [];
  List<Measurement> _measurements = const [];
  List<Medicine> _medicines = const [];
  List<TemperatureEntry> _temperatures = const [];
  List<ChildToothEntry> _childTeeth = const [];
  List<VaccineEntry> _vaccines = const [];
  List<SleepEntry> _sleeps = const [];
  List<Treatment> _treatments = const [];
  List<TreatmentDose> _treatmentDoses = const [];
  List<UsefulNumber> _usefulNumbers = const [];
  AppPreferences _preferences = AppPreferences.defaults();
  AuthSession? _authSession;
  String? _activeChildId;

  bool get isReady => _isReady;
  bool get isLoading => _isLoading;
  List<Child> get children => List.unmodifiable(_children);
  List<FeedingEntry> get feedings => List.unmodifiable(_feedings);
  List<DiaperChangeEntry> get diaperChanges =>
      List.unmodifiable(_diaperChanges);
  List<DiaperStockItem> get diaperStock => List.unmodifiable(_diaperStock);
  List<ChildMilestoneEntry> get childDevelopmentMilestones =>
      List.unmodifiable(_developmentMilestones);
  List<DiversificationFoodEntry> get diversificationFoods =>
      List.unmodifiable(_diversificationFoods);
  List<DiversificationRecord> get diversificationRecords =>
      List.unmodifiable(_diversificationRecords);
  List<FormulaLot> get formulaLots => List.unmodifiable(_formulaLots);
  List<Measurement> get measurements => List.unmodifiable(_measurements);
  List<Medicine> get medicines => List.unmodifiable(_medicines);
  List<TemperatureEntry> get temperatures => List.unmodifiable(_temperatures);
  List<ChildToothEntry> get childTeeth => List.unmodifiable(_childTeeth);
  List<VaccineEntry> get vaccines => List.unmodifiable(_vaccines);
  List<SleepEntry> get sleeps => List.unmodifiable(_sleeps);
  List<Treatment> get treatments => List.unmodifiable(_treatments);
  List<TreatmentDose> get treatmentDoses => List.unmodifiable(_treatmentDoses);
  List<UsefulNumber> get usefulNumbers => List.unmodifiable(_usefulNumbers);
  AppPreferences get preferences => _preferences;
  AuthSession? get authSession => _authSession;
  bool get isAuthenticated => _authSession != null && !_authSession!.isGuest;
  bool get hasProAccess => _authSession?.hasProAccess ?? false;
  String? get activeChildId => _activeChildId;
  bool get isDriveAuthenticated => _googleDriveSyncService.isAuthenticated;
  bool get isDriveBusy => _googleDriveSyncService.isBusy;
  String? get driveError => _googleDriveSyncService.lastError;
  DateTime? get lastDriveSyncAt => _googleDriveSyncService.lastDriveSyncAt;

  Child? get activeChild {
    if (_activeChildId == null) {
      return _children.isEmpty ? null : _children.first;
    }

    for (final child in _children) {
      if (child.id == _activeChildId) {
        return child;
      }
    }

    return _children.isEmpty ? null : _children.first;
  }

  Future<void> load() async {
    if (_isLoading) {
      return;
    }

    await _googleDriveSyncService.initialize();

    _isLoading = true;
    notifyListeners();

    final children = await _childRepository.getChildren();
    final authSession = await _authRepository.getSession();
    final activeChildId = await _childRepository.getActiveChildId();
    final diaperChanges = await _dashboardActivityRepository.getDiaperChanges();
    final diaperStock = await _diaperStockRepository.getItems();
    final feedings = await _dashboardActivityRepository.getFeedings();
    final developmentMilestones = await _developmentRepository.getMilestones();
    final diversificationFoods = await _diversificationRepository.getFoods();
    final diversificationRecords =
        await _diversificationRepository.getRecords();
    final formulaLots = await _formulaRepository.getFormulaLots();
    final measurements = await _measurementRepository.getAllMeasurements();
    final medicines = await _medicineRepository.getMedicines();
    final preferences = await _appPreferencesRepository.getPreferences();
    final temperatures = await _temperatureRepository.getTemperatures();
    final childTeeth = await _teethingRepository.getChildTeeth();
    final vaccines = await _vaccineRepository.getVaccines();
    final sleeps = await _dashboardActivityRepository.getSleepEntries();
    final treatmentDoses = await _treatmentRepository.getDoses();
    final treatments = await _treatmentRepository.getTreatments();
    final usefulNumbers = await _usefulNumberRepository.getUsefulNumbers();

    _children = children;
    _authSession = authSession;
    _diaperChanges = diaperChanges;
    _diaperStock = diaperStock;
    _feedings = feedings;
    _developmentMilestones = developmentMilestones.isEmpty
        ? _seedDevelopmentMilestones(children)
        : developmentMilestones;
    if (diversificationFoods.isEmpty && diversificationRecords.isEmpty) {
      final seeded = _seedDiversificationForChildren(children);
      _diversificationFoods = seeded.$1;
      _diversificationRecords = seeded.$2;
    } else {
      _diversificationFoods = diversificationFoods;
      _diversificationRecords = diversificationRecords;
    }
    _formulaLots = formulaLots.isEmpty ? seedFormulaLots : formulaLots;
    _measurements = measurements;
    _medicines = medicines;
    _preferences = preferences ?? AppPreferences.defaults();
    _temperatures = temperatures;
    _childTeeth =
        childTeeth.isEmpty ? _seedTeethingForChildren(children) : childTeeth;
    _vaccines =
        vaccines.isEmpty ? _seedVaccinesForChildren(children) : vaccines;
    _sleeps = sleeps;
    _treatmentDoses = treatmentDoses;
    _treatments = treatments;
    _usefulNumbers =
        usefulNumbers.isEmpty ? defaultUsefulNumbers : usefulNumbers;
    _activeChildId = _resolveActiveChildId(children, activeChildId);
    _isReady = true;
    _isLoading = false;
    notifyListeners();

    if (_activeChildId != activeChildId) {
      await _childRepository.setActiveChildId(_activeChildId);
    }
    if (developmentMilestones.isEmpty && _developmentMilestones.isNotEmpty) {
      await _developmentRepository.saveMilestones(_developmentMilestones);
    }
    if (diversificationFoods.isEmpty && diversificationRecords.isEmpty) {
      await _diversificationRepository.saveFoods(_diversificationFoods);
      await _diversificationRepository.saveRecords(_diversificationRecords);
    }
    if (formulaLots.isEmpty && _formulaLots.isNotEmpty) {
      await _formulaRepository.saveFormulaLots(_formulaLots);
    }
    if (childTeeth.isEmpty && _childTeeth.isNotEmpty) {
      await _teethingRepository.saveChildTeeth(_childTeeth);
    }
    if (vaccines.isEmpty && _vaccines.isNotEmpty) {
      await _vaccineRepository.saveVaccines(_vaccines);
    }
    if (preferences == null) {
      await _appPreferencesRepository.savePreferences(_preferences);
    }
    if (usefulNumbers.isEmpty && _usefulNumbers.isNotEmpty) {
      await _usefulNumberRepository.saveUsefulNumbers(_usefulNumbers);
    }
    await _rescheduleNotifications();
  }

  Future<void> selectActiveChild(String childId) async {
    if (_activeChildId == childId) {
      return;
    }

    _activeChildId = childId;
    notifyListeners();
    await _childRepository.setActiveChildId(childId);
  }

  Future<void> continueAsGuest() async {
    final now = DateTime.now();
    final session = AuthSession(
      id: 'guest',
      email: 'guest@local',
      isGuest: true,
      plan: 'free',
      planStatus: 'inactive',
      createdAt: now,
      lastLoginAt: now,
    );
    _authSession = session;
    notifyListeners();
    await _authRepository.saveSession(session);
  }

  Future<void> signInWithEmail({
    required String email,
    required String password,
  }) async {
    if (email.trim().isEmpty || password.length < 6) {
      throw ArgumentError('Emailul si parola sunt obligatorii.');
    }

    final now = DateTime.now();
    final session = AuthSession(
      id: 'user-${email.trim().toLowerCase().hashCode.abs()}',
      email: email.trim().toLowerCase(),
      isGuest: false,
      plan: 'free',
      planStatus: 'inactive',
      createdAt: _authSession?.createdAt ?? now,
      lastLoginAt: now,
    );
    _authSession = session;
    notifyListeners();
    await _authRepository.saveSession(session);
  }

  Future<void> registerWithEmail({
    required String email,
    required String password,
    required bool acceptedTerms,
  }) async {
    if (!acceptedTerms) {
      throw ArgumentError('Trebuie sa accepti termenii si politica.');
    }
    await signInWithEmail(email: email, password: password);
  }

  Future<void> signOut() async {
    _authSession = null;
    notifyListeners();
    await _authRepository.clearSession();
  }

  Future<void> activateLocalTrial() async {
    final now = DateTime.now();
    final session = _authSession ??
        AuthSession(
          id: 'guest',
          email: 'guest@local',
          isGuest: true,
          plan: 'free',
          planStatus: 'inactive',
          createdAt: now,
          lastLoginAt: now,
        );
    final upgraded = session.copyWith(
      plan: 'pro',
      planStatus: 'trialing',
      lastLoginAt: now,
    );
    _authSession = upgraded;
    notifyListeners();
    await _authRepository.saveSession(upgraded);
  }

  Future<void> addChild({
    required String name,
    required DateTime birthDate,
    required ChildSex sex,
    ChildCountryCode? country,
  }) async {
    final now = DateTime.now();
    final child = Child(
      id: 'child-${now.microsecondsSinceEpoch}',
      name: name.trim(),
      birthDate: birthDate,
      sex: sex,
      country: country,
      createdAt: now,
      lastModified: now,
    );

    final nextChildren = [..._children, child];
    _children = nextChildren;
    final nextVaccines = [
      ..._vaccines,
      ..._seedVaccinesForChildren([child])
    ];
    final nextMilestones = [
      ..._developmentMilestones,
      ..._seedDevelopmentMilestones([child]),
    ];
    final seededDiversification = _seedDiversificationForChildren([child]);
    _vaccines = nextVaccines;
    _developmentMilestones = nextMilestones;
    _diversificationFoods = [
      ..._diversificationFoods,
      ...seededDiversification.$1,
    ];
    _diversificationRecords = [
      ..._diversificationRecords,
      ...seededDiversification.$2,
    ];
    _activeChildId = child.id;
    notifyListeners();
    await _childRepository.saveChildren(nextChildren);
    await _childRepository.setActiveChildId(child.id);
    await _vaccineRepository.saveVaccines(nextVaccines);
    await _developmentRepository.saveMilestones(nextMilestones);
    await _diversificationRepository.saveFoods(_diversificationFoods);
    await _diversificationRepository.saveRecords(_diversificationRecords);
    await _rescheduleNotifications();
  }

  Future<void> updateChild({
    required String id,
    required String name,
    required DateTime birthDate,
    required ChildSex sex,
    ChildCountryCode? country,
  }) async {
    final index = _children.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final updated = _children[index].copyWith(
      name: name.trim(),
      birthDate: birthDate,
      sex: sex,
      country: country,
      lastModified: DateTime.now(),
    );
    final nextChildren = [..._children];
    nextChildren[index] = updated;
    _children = nextChildren;
    notifyListeners();
    await _childRepository.saveChildren(nextChildren);
    await _rescheduleNotifications();
  }

  Future<void> deleteChild(String id) async {
    if (_children.length <= 1) {
      return;
    }

    final nextChildren =
        _children.where((item) => item.id != id).toList(growable: false);
    _children = nextChildren;
    _measurements = _measurements
        .where((item) => item.childId != id)
        .toList(growable: false);
    _feedings =
        _feedings.where((item) => item.childId != id).toList(growable: false);
    _diaperChanges = _diaperChanges
        .where((item) => item.childId != id)
        .toList(growable: false);
    _diaperStock = _diaperStock
        .map(
          (item) => item.copyWith(
            usedBy: item.usedBy
                .where((childId) => childId != id)
                .toList(growable: false),
          ),
        )
        .toList(growable: false);
    _sleeps =
        _sleeps.where((item) => item.childId != id).toList(growable: false);
    _temperatures = _temperatures
        .where((item) => item.childId != id)
        .toList(growable: false);
    _vaccines =
        _vaccines.where((item) => item.childId != id).toList(growable: false);
    _childTeeth =
        _childTeeth.where((item) => item.childId != id).toList(growable: false);
    _diversificationFoods = _diversificationFoods
        .where((item) => item.childId != id)
        .toList(growable: false);
    _diversificationRecords = _diversificationRecords
        .where((item) => item.childId != id)
        .toList(growable: false);
    _formulaLots = _formulaLots
        .map(
          (item) => item.copyWith(
            usedBy: item.usedBy
                .where((childId) => childId != id)
                .toList(growable: false),
          ),
        )
        .toList(growable: false);
    _developmentMilestones = _developmentMilestones
        .where((item) => item.childId != id)
        .toList(growable: false);
    final removedTreatmentIds = _treatments
        .where((item) => item.childId == id)
        .map((item) => item.id)
        .toSet();
    _treatments =
        _treatments.where((item) => item.childId != id).toList(growable: false);
    _treatmentDoses = _treatmentDoses
        .where((item) => !removedTreatmentIds.contains(item.treatmentId))
        .toList(growable: false);

    if (_activeChildId == id) {
      _activeChildId = nextChildren.first.id;
    }

    notifyListeners();
    await _childRepository.saveChildren(nextChildren);
    await _childRepository.setActiveChildId(_activeChildId);
    await _measurementRepository.saveMeasurements(_measurements);
    await _dashboardActivityRepository.saveFeedings(_feedings);
    await _dashboardActivityRepository.saveDiaperChanges(_diaperChanges);
    await _diaperStockRepository.saveItems(_diaperStock);
    await _dashboardActivityRepository.saveSleepEntries(_sleeps);
    await _temperatureRepository.saveTemperatures(_temperatures);
    await _vaccineRepository.saveVaccines(_vaccines);
    await _teethingRepository.saveChildTeeth(_childTeeth);
    await _diversificationRepository.saveFoods(_diversificationFoods);
    await _diversificationRepository.saveRecords(_diversificationRecords);
    await _formulaRepository.saveFormulaLots(_formulaLots);
    await _developmentRepository.saveMilestones(_developmentMilestones);
    await _treatmentRepository.saveTreatments(_treatments);
    await _treatmentRepository.saveDoses(_treatmentDoses);
    await _rescheduleNotifications();
  }

  List<Measurement> measurementsForChild(
    String childId, {
    MeasurementType? type,
  }) {
    final filtered = _measurements.where((item) {
      if (item.childId != childId) {
        return false;
      }

      return type == null || item.type == type;
    }).toList(growable: false);

    filtered.sort((left, right) => right.date.compareTo(left.date));
    return filtered;
  }

  Measurement? latestMeasurementForChild(
    String childId, {
    MeasurementType? type,
  }) {
    final items = measurementsForChild(childId, type: type);
    return items.isEmpty ? null : items.first;
  }

  List<FeedingEntry> feedingsForChild(String childId) {
    final filtered = _feedings
        .where((item) => item.childId == childId)
        .toList(growable: false);
    filtered.sort((left, right) => right.occurredAt.compareTo(left.occurredAt));
    return filtered;
  }

  List<ChildMilestoneEntry> milestonesForChild(String childId) {
    final filtered = _developmentMilestones
        .where((item) => item.childId == childId)
        .toList(growable: false);
    filtered.sort((left, right) {
      var leftAge = 0;
      for (final milestone in developmentMilestones) {
        if (milestone.id == left.milestoneId) {
          leftAge = milestone.ageMonths;
          break;
        }
      }
      var rightAge = 0;
      for (final milestone in developmentMilestones) {
        if (milestone.id == right.milestoneId) {
          rightAge = milestone.ageMonths;
          break;
        }
      }
      return leftAge.compareTo(rightAge);
    });
    return filtered;
  }

  FeedingEntry? latestFeedingForChild(String childId) {
    final items = feedingsForChild(childId);
    return items.isEmpty ? null : items.first;
  }

  List<DiaperChangeEntry> diaperChangesForChild(String childId) {
    final filtered = _diaperChanges
        .where((item) => item.childId == childId)
        .toList(growable: false);
    filtered.sort((left, right) => right.occurredAt.compareTo(left.occurredAt));
    return filtered;
  }

  DiaperChangeEntry? latestDiaperChangeForChild(String childId) {
    final items = diaperChangesForChild(childId);
    return items.isEmpty ? null : items.first;
  }

  List<DiaperStockItem> diaperStockForChild(String childId) {
    final assigned = _diaperStock
        .where((item) => item.usedBy.isEmpty || item.usedBy.contains(childId))
        .toList(growable: false);
    assigned.sort((left, right) {
      final statusCompare = right.status().index.compareTo(left.status().index);
      if (statusCompare != 0) {
        return statusCompare;
      }
      return left.displayBrand.compareTo(right.displayBrand);
    });
    return assigned;
  }

  DiaperStockItem? activeDiaperStockForChild(String childId) {
    final assigned = _diaperStock
        .where((item) => item.usedBy.contains(childId) && item.stockCount > 0)
        .toList(growable: false);
    assigned.sort(
      (left, right) => right.lastRestockDate.compareTo(left.lastRestockDate),
    );
    return assigned.isEmpty ? null : assigned.first;
  }

  List<SleepEntry> sleepsForChild(String childId) {
    final filtered = _sleeps
        .where((item) => item.childId == childId)
        .toList(growable: false);
    filtered.sort((left, right) => right.startAt.compareTo(left.startAt));
    return filtered;
  }

  List<TemperatureEntry> temperaturesForChild(String childId) {
    final filtered = _temperatures
        .where((item) => item.childId == childId)
        .toList(growable: false);
    filtered.sort((left, right) => right.occurredAt.compareTo(left.occurredAt));
    return filtered;
  }

  List<VaccineEntry> vaccinesForChild(String childId) {
    final filtered = _vaccines
        .where((item) => item.childId == childId)
        .toList(growable: false);
    filtered.sort((left, right) => left.dueDate.compareTo(right.dueDate));
    return filtered;
  }

  List<ChildToothEntry> teethForChild(String childId) {
    final filtered = _childTeeth
        .where((item) => item.childId == childId)
        .toList(growable: false);
    filtered.sort((left, right) {
      final leftIndex =
          primaryTeeth.indexWhere((item) => item.id == left.toothId);
      final rightIndex =
          primaryTeeth.indexWhere((item) => item.id == right.toothId);
      return leftIndex.compareTo(rightIndex);
    });
    return filtered;
  }

  ChildToothEntry? toothRecordForChild(String childId, String toothId) {
    for (final item in _childTeeth) {
      if (item.childId == childId && item.toothId == toothId) {
        return item;
      }
    }
    return null;
  }

  List<DiversificationFoodEntry> diversificationFoodsForChild(String childId) {
    final filtered = _diversificationFoods
        .where((item) => item.childId == childId)
        .toList(growable: false);
    filtered.sort(
      (left, right) => right.introducedAt.compareTo(left.introducedAt),
    );
    return filtered;
  }

  List<FormulaLot> formulaLotsForChild(String childId) {
    final assigned = _formulaLots
        .where((item) => item.usedBy.contains(childId))
        .toList(growable: false);
    assigned.sort(
      (left, right) => right.lastRestockDate.compareTo(left.lastRestockDate),
    );
    return assigned;
  }

  FormulaLot? activeFormulaLotForChild(String childId) {
    final items = formulaLotsForChild(childId);
    return items.isEmpty ? null : items.first;
  }

  DiversificationRecord? diversificationRecordForChild(String childId) {
    for (final item in _diversificationRecords) {
      if (item.childId == childId) {
        return item;
      }
    }
    return null;
  }

  TemperatureEntry? latestTemperatureForChild(String childId) {
    final items = temperaturesForChild(childId);
    return items.isEmpty ? null : items.first;
  }

  SleepEntry? activeSleepForChild(String childId) {
    for (final item in sleepsForChild(childId)) {
      if (item.isActive) {
        return item;
      }
    }

    return null;
  }

  SleepEntry? latestCompletedSleepForChild(String childId) {
    for (final item in sleepsForChild(childId)) {
      if (!item.isActive) {
        return item;
      }
    }

    return null;
  }

  List<Treatment> treatmentsForChild(String childId) {
    final filtered = _treatments
        .where((item) => item.childId == childId)
        .toList(growable: false);
    filtered.sort((left, right) => right.createdAt.compareTo(left.createdAt));
    return filtered;
  }

  List<TreatmentDose> dosesForTreatment(String treatmentId) {
    final filtered = _treatmentDoses
        .where((item) => item.treatmentId == treatmentId)
        .toList(growable: false);
    filtered.sort((left, right) => right.takenAt.compareTo(left.takenAt));
    return filtered;
  }

  TreatmentDoseInfo? nextTreatmentDoseForChild(String childId) {
    final activeTreatments = treatmentsForChild(childId)
        .where((item) => item.status == TreatmentStatus.active)
        .toList(growable: false);
    if (activeTreatments.isEmpty) {
      return null;
    }

    TreatmentDoseInfo? nextInfo;
    for (final treatment in activeTreatments) {
      final nextDoseTime = calculateNextDoseTime(treatment);
      if (nextDoseTime == null) {
        continue;
      }
      if (nextInfo == null || nextDoseTime.isBefore(nextInfo.nextDoseTime)) {
        nextInfo = TreatmentDoseInfo(
          treatment: treatment,
          nextDoseTime: nextDoseTime,
        );
      }
    }

    return nextInfo;
  }

  Future<void> addTreatment({
    required String childId,
    required String medicineName,
    required String dosage,
    required TreatmentFrequency frequency,
    required DateTime startDate,
    String? condition,
    int? durationDays,
    String? notes,
    String? medicineUnit,
    int? customMinutes,
  }) async {
    final now = DateTime.now().toIso8601String();
    final treatment = Treatment(
      id: 'treat-${DateTime.now().microsecondsSinceEpoch}',
      childId: childId,
      medicineName: medicineName.trim(),
      dosage: dosage.trim(),
      frequency: frequency,
      startDate: startDate.toIso8601String(),
      status: TreatmentStatus.active,
      createdAt: now,
      lastModified: now,
      customMinutes: customMinutes,
      condition: _normalizedNotes(condition),
      durationDays: durationDays,
      notes: _normalizedNotes(notes),
      medicineUnit: _normalizedNotes(medicineUnit),
    );

    final nextItems = [..._treatments, treatment];
    _treatments = nextItems;
    notifyListeners();
    await _treatmentRepository.saveTreatments(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> updateTreatment({
    required String id,
    required String medicineName,
    required String dosage,
    required TreatmentFrequency frequency,
    required DateTime startDate,
    String? condition,
    int? durationDays,
    String? notes,
    String? medicineUnit,
    int? customMinutes,
  }) async {
    final index = _treatments.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final current = _treatments[index];
    final updated = Treatment(
      id: current.id,
      childId: current.childId,
      medicineName: medicineName.trim(),
      dosage: dosage.trim(),
      frequency: frequency,
      startDate: startDate.toIso8601String(),
      status: current.status,
      createdAt: current.createdAt,
      lastModified: DateTime.now().toIso8601String(),
      customMinutes: customMinutes,
      condition: _normalizedNotes(condition),
      endDate: current.endDate,
      durationDays: durationDays,
      notes: _normalizedNotes(notes),
      medicineUnit: _normalizedNotes(medicineUnit),
    );

    final nextItems = [..._treatments];
    nextItems[index] = updated;
    _treatments = nextItems;
    notifyListeners();
    await _treatmentRepository.saveTreatments(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> setTreatmentStatus(
    String id,
    TreatmentStatus status,
  ) async {
    final index = _treatments.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final updated = _treatments[index].copyWith(
      status: status,
      lastModified: DateTime.now().toIso8601String(),
    );

    final nextItems = [..._treatments];
    nextItems[index] = updated;
    _treatments = nextItems;
    notifyListeners();
    await _treatmentRepository.saveTreatments(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> deleteTreatment(String id) async {
    final nextTreatments =
        _treatments.where((item) => item.id != id).toList(growable: false);
    final nextDoses = _treatmentDoses
        .where((item) => item.treatmentId != id)
        .toList(growable: false);
    _treatments = nextTreatments;
    _treatmentDoses = nextDoses;
    notifyListeners();
    await _treatmentRepository.saveTreatments(nextTreatments);
    await _treatmentRepository.saveDoses(nextDoses);
    await _rescheduleNotifications();
  }

  Future<void> addTreatmentDose({
    required Treatment treatment,
    required DateTime takenAt,
    String? dosage,
    bool skipped = false,
    bool consumeFromStock = true,
    String? notes,
  }) async {
    final now = DateTime.now().toIso8601String();
    final resolvedDosage =
        dosage?.trim().isNotEmpty == true ? dosage!.trim() : treatment.dosage;
    if (!skipped && consumeFromStock) {
      await _consumeMedicineForDose(treatment.medicineName, resolvedDosage);
    }
    final dose = TreatmentDose(
      id: 'dose-${DateTime.now().microsecondsSinceEpoch}',
      treatmentId: treatment.id,
      childId: treatment.childId,
      takenAt: takenAt.toIso8601String(),
      dosage: resolvedDosage,
      skipped: skipped,
      createdAt: now,
      notes: _normalizedNotes(notes),
    );

    final nextItems = [..._treatmentDoses, dose];
    _treatmentDoses = nextItems;
    notifyListeners();
    await _treatmentRepository.saveDoses(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> addMedicine({
    required String name,
    required double quantity,
    required MedicineUnit unit,
    required int shelfLifeDays,
    String? producer,
    double? dosage,
    DateTime? openedAt,
    String? notes,
  }) async {
    final now = DateTime.now();
    final medicine = Medicine(
      id: 'med-${now.microsecondsSinceEpoch}',
      name: name.trim(),
      producer: _normalizedNotes(producer),
      dosage: dosage,
      quantity: quantity,
      initialQuantity: quantity,
      unit: unit,
      openedAt: openedAt,
      shelfLifeDays: shelfLifeDays,
      status: MedicineStatus.active,
      notes: _normalizedNotes(notes),
      createdAt: now,
      lastModified: now,
    );

    final nextItems = [medicine, ..._medicines];
    _medicines = nextItems;
    notifyListeners();
    await _medicineRepository.saveMedicines(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> updateMedicine({
    required String id,
    required String name,
    required double quantity,
    required double initialQuantity,
    required MedicineUnit unit,
    required int shelfLifeDays,
    required MedicineStatus status,
    String? producer,
    double? dosage,
    DateTime? openedAt,
    String? notes,
  }) async {
    final index = _medicines.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final updated = _medicines[index].copyWith(
      name: name.trim(),
      producer: _normalizedNotes(producer),
      dosage: dosage,
      quantity: quantity,
      initialQuantity: initialQuantity,
      unit: unit,
      openedAt: openedAt,
      shelfLifeDays: shelfLifeDays,
      status: status,
      notes: _normalizedNotes(notes),
      lastModified: DateTime.now(),
      clearProducer: _normalizedNotes(producer) == null,
      clearDosage: dosage == null,
      clearOpenedAt: openedAt == null,
      clearNotes: _normalizedNotes(notes) == null,
    );

    final nextItems = [..._medicines];
    nextItems[index] = updated;
    _medicines = nextItems;
    notifyListeners();
    await _medicineRepository.saveMedicines(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> updateMedicineQuantity(String id, double delta) async {
    final index = _medicines.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final current = _medicines[index];
    final updated = current.copyWith(
      quantity: (current.quantity + delta).clamp(0, 1000000).toDouble(),
      lastModified: DateTime.now(),
    );
    final nextItems = [..._medicines];
    nextItems[index] = updated;
    _medicines = nextItems;
    notifyListeners();
    await _medicineRepository.saveMedicines(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> deleteMedicine(String id) async {
    final nextItems =
        _medicines.where((item) => item.id != id).toList(growable: false);
    _medicines = nextItems;
    notifyListeners();
    await _medicineRepository.saveMedicines(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> _consumeMedicineForDose(
    String medicineName,
    String dosage,
  ) async {
    final amount = _parseDosageAmount(dosage);
    if (amount <= 0) {
      return;
    }

    final normalizedName = medicineName.trim().toLowerCase();
    final index = _medicines.indexWhere(
      (item) =>
          item.status == MedicineStatus.active &&
          item.name.trim().toLowerCase() == normalizedName,
    );
    if (index == -1) {
      return;
    }

    final current = _medicines[index];
    final updated = current.copyWith(
      quantity: (current.quantity - amount).clamp(0, 1000000),
      openedAt: current.openedAt ?? DateTime.now(),
      lastModified: DateTime.now(),
    );
    final nextItems = [..._medicines];
    nextItems[index] = updated;
    _medicines = nextItems;
    await _medicineRepository.saveMedicines(nextItems);
  }

  double _parseDosageAmount(String value) {
    final match = RegExp(r'(\d+(?:[,.]\d+)?)').firstMatch(value);
    if (match == null) {
      return 0;
    }
    return double.tryParse(match.group(1)!.replaceAll(',', '.')) ?? 0;
  }

  Future<void> addMeasurement({
    required MeasurementType type,
    required double baseValue,
    required DateTime date,
    String? notes,
  }) async {
    final child = activeChild;
    if (child == null) {
      return;
    }

    final measurement = Measurement(
      id: 'm-${DateTime.now().microsecondsSinceEpoch}',
      childId: child.id,
      type: type,
      value: baseValue,
      date: date,
      notes: _normalizedNotes(notes),
      ageInMonths: _calculateAgeInMonths(child.birthDate, date),
    );

    final nextItems = [..._measurements, measurement];
    _measurements = nextItems;
    notifyListeners();
    await _measurementRepository.saveMeasurements(nextItems);
  }

  Future<void> addFeeding({
    required String childId,
    required FeedingType type,
    int? volumeMl,
    int? preparedVolumeMl,
    int? preparedPortions,
    String? formulaLotId,
    bool consumeFromStock = true,
    int? leftBreastSeconds,
    int? rightBreastSeconds,
    String? notes,
    DateTime? occurredAt,
  }) async {
    final portionsToConsume = type == FeedingType.formula && consumeFromStock
        ? (preparedPortions ?? ((volumeMl ?? 0) / 30).ceil()).clamp(0, 1000000)
        : 0;
    final resolvedFormulaLotId = type == FeedingType.formula
        ? formulaLotId ?? activeFormulaLotForChild(childId)?.id
        : null;
    final entry = FeedingEntry(
      id: 'feed-${DateTime.now().microsecondsSinceEpoch}',
      childId: childId,
      type: type,
      occurredAt: occurredAt ?? DateTime.now(),
      volumeMl: volumeMl,
      preparedVolumeMl: preparedVolumeMl,
      preparedPortions: preparedPortions,
      formulaLotId: resolvedFormulaLotId,
      consumedFromStock: portionsToConsume > 0 && resolvedFormulaLotId != null,
      leftBreastSeconds: leftBreastSeconds,
      rightBreastSeconds: rightBreastSeconds,
      notes: _normalizedNotes(notes),
    );

    final nextItems = [..._feedings, entry];
    _feedings = nextItems;
    await _dashboardActivityRepository.saveFeedings(nextItems);
    if (portionsToConsume > 0 && resolvedFormulaLotId != null) {
      await _consumeFormulaLotSilently(resolvedFormulaLotId, portionsToConsume);
    }
    notifyListeners();
    await _rescheduleNotifications();
  }

  Future<void> updateFeeding({
    required String id,
    required FeedingType type,
    int? volumeMl,
    int? preparedVolumeMl,
    int? preparedPortions,
    String? formulaLotId,
    bool consumeFromStock = false,
    int? leftBreastSeconds,
    int? rightBreastSeconds,
    String? notes,
    DateTime? occurredAt,
  }) async {
    final index = _feedings.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final current = _feedings[index];
    await _restoreFormulaStockFromFeeding(current);
    final resolvedFormulaLotId = type == FeedingType.formula
        ? formulaLotId ??
            current.formulaLotId ??
            activeFormulaLotForChild(current.childId)?.id
        : null;
    final portionsToConsume = type == FeedingType.formula && consumeFromStock
        ? (preparedPortions ??
                current.preparedPortions ??
                ((volumeMl ?? 0) / 30).ceil())
            .clamp(0, 1000000)
        : 0;
    final updated = current.copyWith(
      type: type,
      occurredAt: occurredAt ?? current.occurredAt,
      volumeMl: volumeMl,
      preparedVolumeMl: preparedVolumeMl,
      preparedPortions: preparedPortions,
      formulaLotId: resolvedFormulaLotId,
      consumedFromStock: portionsToConsume > 0 && resolvedFormulaLotId != null,
      leftBreastSeconds: leftBreastSeconds,
      rightBreastSeconds: rightBreastSeconds,
      notes: _normalizedNotes(notes),
    );

    final nextItems = [..._feedings];
    nextItems[index] = updated;
    _feedings = nextItems;
    await _dashboardActivityRepository.saveFeedings(nextItems);
    if (portionsToConsume > 0 && resolvedFormulaLotId != null) {
      await _consumeFormulaLotSilently(resolvedFormulaLotId, portionsToConsume);
    }
    notifyListeners();
    await _rescheduleNotifications();
  }

  Future<void> deleteFeeding(String id) async {
    final removed = _feedings.where((item) => item.id == id).toList();
    for (final item in removed) {
      await _restoreFormulaStockFromFeeding(item);
    }
    final nextItems =
        _feedings.where((item) => item.id != id).toList(growable: false);
    _feedings = nextItems;
    notifyListeners();
    await _dashboardActivityRepository.saveFeedings(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> addFormulaLot({
    required String brand,
    String? variant,
    int? numberOfPackages,
    int? packageGrams,
    required int doseMl,
    required int stockCount,
    required int avgDailyUsage,
    String? notes,
    List<String> usedBy = const [],
  }) async {
    final now = DateTime.now();
    final item = FormulaLot(
      id: 'formula-${now.microsecondsSinceEpoch}',
      brand: brand.trim(),
      variant: _normalizedNotes(variant),
      numberOfPackages: numberOfPackages,
      packageGrams: packageGrams,
      doseMl: doseMl,
      stockCount: stockCount,
      avgDailyUsage: avgDailyUsage,
      consumedPortions: 0,
      lastRestockDate: now,
      notes: _normalizedNotes(notes),
      lastModified: now,
      usedBy: usedBy,
    );

    final nextItems = [item, ..._formulaLots];
    _formulaLots = nextItems;
    notifyListeners();
    await _formulaRepository.saveFormulaLots(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> updateFormulaLot({
    required String id,
    required String brand,
    String? variant,
    int? numberOfPackages,
    int? packageGrams,
    required int doseMl,
    required int stockCount,
    required int avgDailyUsage,
    String? notes,
  }) async {
    final index = _formulaLots.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final updated = _formulaLots[index].copyWith(
      brand: brand.trim(),
      variant: _normalizedNotes(variant),
      numberOfPackages: numberOfPackages,
      packageGrams: packageGrams,
      doseMl: doseMl,
      stockCount: stockCount,
      avgDailyUsage: avgDailyUsage,
      notes: _normalizedNotes(notes),
      lastModified: DateTime.now(),
    );
    final nextItems = [..._formulaLots];
    nextItems[index] = updated;
    _formulaLots = nextItems;
    notifyListeners();
    await _formulaRepository.saveFormulaLots(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> deleteFormulaLot(String id) async {
    final nextItems =
        _formulaLots.where((item) => item.id != id).toList(growable: false);
    _formulaLots = nextItems;
    notifyListeners();
    await _formulaRepository.saveFormulaLots(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> assignFormulaLotToChild({
    required String formulaLotId,
    required String childId,
  }) async {
    final nextItems = _formulaLots.map((item) {
      if (item.id == formulaLotId) {
        final nextUsedBy = {...item.usedBy, childId}.toList(growable: false);
        return item.copyWith(
          usedBy: nextUsedBy,
          lastModified: DateTime.now(),
        );
      }
      if (!item.usedBy.contains(childId)) {
        return item;
      }
      final remaining = item.usedBy
          .where((entry) => entry != childId)
          .toList(growable: false);
      return item.copyWith(
        usedBy: remaining,
        lastModified: DateTime.now(),
      );
    }).toList(growable: false);

    _formulaLots = nextItems;
    notifyListeners();
    await _formulaRepository.saveFormulaLots(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> restockFormulaLot(String id, int amount) async {
    final index = _formulaLots.indexWhere((item) => item.id == id);
    if (index == -1 || amount <= 0) {
      return;
    }

    final current = _formulaLots[index];
    final updated = current.copyWith(
      stockCount: current.stockCount + amount,
      lastRestockDate: DateTime.now(),
      lastModified: DateTime.now(),
    );
    final nextItems = [..._formulaLots];
    nextItems[index] = updated;
    _formulaLots = nextItems;
    notifyListeners();
    await _formulaRepository.saveFormulaLots(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> consumeFormulaLot(String id, int amount) async {
    final index = _formulaLots.indexWhere((item) => item.id == id);
    if (index == -1 || amount <= 0) {
      return;
    }

    final current = _formulaLots[index];
    final updated = current.copyWith(
      stockCount: (current.stockCount - amount).clamp(0, 1000000),
      consumedPortions: (current.consumedPortions ?? 0) + amount,
      lastModified: DateTime.now(),
    );
    final nextItems = [..._formulaLots];
    nextItems[index] = updated;
    _formulaLots = nextItems;
    notifyListeners();
    await _formulaRepository.saveFormulaLots(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> _consumeFormulaLotSilently(String id, int amount) async {
    final index = _formulaLots.indexWhere((item) => item.id == id);
    if (index == -1 || amount <= 0) {
      return;
    }

    final current = _formulaLots[index];
    final updated = current.copyWith(
      stockCount: (current.stockCount - amount).clamp(0, 1000000),
      consumedPortions: (current.consumedPortions ?? 0) + amount,
      lastModified: DateTime.now(),
    );
    final nextItems = [..._formulaLots];
    nextItems[index] = updated;
    _formulaLots = nextItems;
    await _formulaRepository.saveFormulaLots(nextItems);
  }

  Future<void> _restoreFormulaStockFromFeeding(FeedingEntry entry) async {
    if (!entry.consumedFromStock || entry.formulaLotId == null) {
      return;
    }
    final portions =
        entry.preparedPortions ?? ((entry.volumeMl ?? 0) / 30).ceil();
    if (portions <= 0) {
      return;
    }

    final index =
        _formulaLots.indexWhere((item) => item.id == entry.formulaLotId);
    if (index == -1) {
      return;
    }

    final current = _formulaLots[index];
    final updated = current.copyWith(
      stockCount: (current.stockCount + portions).clamp(0, 1000000),
      consumedPortions:
          ((current.consumedPortions ?? 0) - portions).clamp(0, 1000000),
      lastModified: DateTime.now(),
    );
    final nextItems = [..._formulaLots];
    nextItems[index] = updated;
    _formulaLots = nextItems;
    await _formulaRepository.saveFormulaLots(nextItems);
  }

  Future<void> addDiaperChange({
    required String childId,
    required DiaperChangeType type,
    String? diaperStockId,
    bool consumeFromStock = true,
    String? notes,
    DateTime? occurredAt,
  }) async {
    final resolvedDiaperStockId =
        diaperStockId ?? activeDiaperStockForChild(childId)?.id;
    final shouldConsume = consumeFromStock && resolvedDiaperStockId != null;
    final entry = DiaperChangeEntry(
      id: 'diaper-${DateTime.now().microsecondsSinceEpoch}',
      childId: childId,
      type: type,
      occurredAt: occurredAt ?? DateTime.now(),
      diaperStockId: resolvedDiaperStockId,
      consumedFromStock: shouldConsume,
      notes: _normalizedNotes(notes),
    );

    final nextItems = [..._diaperChanges, entry];
    _diaperChanges = nextItems;
    await _dashboardActivityRepository.saveDiaperChanges(nextItems);
    if (shouldConsume) {
      await _changeDiaperStockCountSilently(resolvedDiaperStockId, -1);
    }
    notifyListeners();
    await _rescheduleNotifications();
  }

  Future<void> deleteDiaperChange(String id) async {
    final removed = _diaperChanges.where((item) => item.id == id).toList();
    for (final item in removed) {
      if (item.consumedFromStock && item.diaperStockId != null) {
        await _changeDiaperStockCountSilently(item.diaperStockId!, 1);
      }
    }
    final nextItems =
        _diaperChanges.where((item) => item.id != id).toList(growable: false);
    _diaperChanges = nextItems;
    notifyListeners();
    await _dashboardActivityRepository.saveDiaperChanges(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> addDiaperStock({
    required String brand,
    String? customBrand,
    required DiaperSize size,
    required int stockCount,
    required double avgDailyUsage,
    double? price,
    String? notes,
    List<String> usedBy = const [],
  }) async {
    final now = DateTime.now();
    final item = DiaperStockItem(
      id: 'diaper-stock-${now.microsecondsSinceEpoch}',
      brand: brand.trim().isEmpty ? 'pampers' : brand.trim(),
      customBrand: _normalizedNotes(customBrand),
      size: size,
      stockCount: stockCount,
      initialStock: stockCount,
      avgDailyUsage: avgDailyUsage,
      price: price,
      notes: _normalizedNotes(notes),
      lastRestockDate: now,
      lastModified: now,
      usedBy: usedBy,
    );

    final nextItems = [item, ..._diaperStock];
    _diaperStock = nextItems;
    notifyListeners();
    await _diaperStockRepository.saveItems(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> updateDiaperStock({
    required String id,
    required String brand,
    String? customBrand,
    required DiaperSize size,
    required int stockCount,
    required int initialStock,
    required double avgDailyUsage,
    double? price,
    String? notes,
    List<String>? usedBy,
  }) async {
    final index = _diaperStock.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final updated = _diaperStock[index].copyWith(
      brand: brand.trim().isEmpty ? 'pampers' : brand.trim(),
      customBrand: _normalizedNotes(customBrand),
      size: size,
      stockCount: stockCount,
      initialStock: initialStock,
      avgDailyUsage: avgDailyUsage,
      price: price,
      notes: _normalizedNotes(notes),
      usedBy: usedBy,
      lastModified: DateTime.now(),
      clearCustomBrand: _normalizedNotes(customBrand) == null,
      clearPrice: price == null,
      clearNotes: _normalizedNotes(notes) == null,
    );

    final nextItems = [..._diaperStock];
    nextItems[index] = updated;
    _diaperStock = nextItems;
    notifyListeners();
    await _diaperStockRepository.saveItems(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> changeDiaperStockCount(String id, int delta) async {
    final index = _diaperStock.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final current = _diaperStock[index];
    final updated = current.copyWith(
      stockCount: (current.stockCount + delta).clamp(0, 1000000),
      lastRestockDate: delta > 0 ? DateTime.now() : current.lastRestockDate,
      lastModified: DateTime.now(),
    );
    final nextItems = [..._diaperStock];
    nextItems[index] = updated;
    _diaperStock = nextItems;
    notifyListeners();
    await _diaperStockRepository.saveItems(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> _changeDiaperStockCountSilently(String id, int delta) async {
    final index = _diaperStock.indexWhere((item) => item.id == id);
    if (index == -1 || delta == 0) {
      return;
    }

    final current = _diaperStock[index];
    final updated = current.copyWith(
      stockCount: (current.stockCount + delta).clamp(0, 1000000),
      lastRestockDate: delta > 0 ? DateTime.now() : current.lastRestockDate,
      lastModified: DateTime.now(),
    );
    final nextItems = [..._diaperStock];
    nextItems[index] = updated;
    _diaperStock = nextItems;
    await _diaperStockRepository.saveItems(nextItems);
  }

  Future<void> assignDiaperStockToChild({
    required String itemId,
    required String childId,
  }) async {
    final nextItems = _diaperStock.map((item) {
      if (item.id == itemId) {
        return item.copyWith(
          usedBy: {...item.usedBy, childId}.toList(growable: false),
          lastModified: DateTime.now(),
        );
      }
      if (!item.usedBy.contains(childId)) {
        return item;
      }
      final remaining = item.usedBy
          .where((entry) => entry != childId)
          .toList(growable: false);
      return item.copyWith(
        usedBy: remaining,
        lastModified: DateTime.now(),
      );
    }).toList(growable: false);
    _diaperStock = nextItems;
    notifyListeners();
    await _diaperStockRepository.saveItems(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> deleteDiaperStock(String id) async {
    final nextItems =
        _diaperStock.where((item) => item.id != id).toList(growable: false);
    _diaperStock = nextItems;
    notifyListeners();
    await _diaperStockRepository.saveItems(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> startSleep(String childId) async {
    if (activeSleepForChild(childId) != null) {
      return;
    }

    final entry = SleepEntry(
      id: 'sleep-${DateTime.now().microsecondsSinceEpoch}',
      childId: childId,
      startAt: DateTime.now(),
    );

    final nextItems = [..._sleeps, entry];
    _sleeps = nextItems;
    notifyListeners();
    await _dashboardActivityRepository.saveSleepEntries(nextItems);
  }

  Future<void> addSleepSession({
    required String childId,
    required DateTime startAt,
    required DateTime endAt,
    String? notes,
  }) async {
    if (!endAt.isAfter(startAt)) {
      return;
    }

    final entry = SleepEntry(
      id: 'sleep-${DateTime.now().microsecondsSinceEpoch}',
      childId: childId,
      startAt: startAt,
      endAt: endAt,
      notes: _normalizedNotes(notes),
    );

    final nextItems = [..._sleeps, entry];
    _sleeps = nextItems;
    notifyListeners();
    await _dashboardActivityRepository.saveSleepEntries(nextItems);
  }

  Future<void> updateSleepSession({
    required String id,
    required DateTime startAt,
    required DateTime endAt,
    String? notes,
  }) async {
    if (!endAt.isAfter(startAt)) {
      return;
    }

    final index = _sleeps.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final current = _sleeps[index];
    final updated = current.copyWith(
      startAt: startAt,
      endAt: endAt,
      notes: _normalizedNotes(notes),
    );

    final nextItems = [..._sleeps];
    nextItems[index] = updated;
    _sleeps = nextItems;
    notifyListeners();
    await _dashboardActivityRepository.saveSleepEntries(nextItems);
  }

  Future<void> deleteSleepSession(String id) async {
    final nextItems =
        _sleeps.where((item) => item.id != id).toList(growable: false);
    _sleeps = nextItems;
    notifyListeners();
    await _dashboardActivityRepository.saveSleepEntries(nextItems);
  }

  Future<void> stopSleep(String childId) async {
    final activeSleep = activeSleepForChild(childId);
    if (activeSleep == null) {
      return;
    }

    final index = _sleeps.indexWhere((item) => item.id == activeSleep.id);
    if (index == -1) {
      return;
    }

    final nextItems = [..._sleeps];
    nextItems[index] = activeSleep.copyWith(endAt: DateTime.now());
    _sleeps = nextItems;
    notifyListeners();
    await _dashboardActivityRepository.saveSleepEntries(nextItems);
  }

  Future<void> administerTreatmentDose({
    required Treatment treatment,
    String? notes,
    bool consumeFromStock = true,
  }) async {
    await addTreatmentDose(
      treatment: treatment,
      takenAt: DateTime.now(),
      notes: notes,
      consumeFromStock: consumeFromStock,
    );
  }

  Future<void> addTemperature({
    required String childId,
    required double valueCelsius,
    required DateTime occurredAt,
    TemperatureUnit originalUnit = TemperatureUnit.celsius,
    String? notes,
  }) async {
    final entry = TemperatureEntry(
      id: 'temp-${DateTime.now().microsecondsSinceEpoch}',
      childId: childId,
      valueCelsius: valueCelsius,
      occurredAt: occurredAt,
      originalUnit: originalUnit,
      notes: _normalizedNotes(notes),
    );

    final nextItems = [..._temperatures, entry];
    _temperatures = nextItems;
    notifyListeners();
    await _temperatureRepository.saveTemperatures(nextItems);
  }

  Future<void> updateTemperature({
    required String id,
    required double valueCelsius,
    required DateTime occurredAt,
    TemperatureUnit originalUnit = TemperatureUnit.celsius,
    String? notes,
  }) async {
    final index = _temperatures.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final current = _temperatures[index];
    final updated = current.copyWith(
      valueCelsius: valueCelsius,
      occurredAt: occurredAt,
      originalUnit: originalUnit,
      notes: _normalizedNotes(notes),
    );

    final nextItems = [..._temperatures];
    nextItems[index] = updated;
    _temperatures = nextItems;
    notifyListeners();
    await _temperatureRepository.saveTemperatures(nextItems);
  }

  Future<void> deleteTemperature(String id) async {
    final nextItems =
        _temperatures.where((item) => item.id != id).toList(growable: false);
    _temperatures = nextItems;
    notifyListeners();
    await _temperatureRepository.saveTemperatures(nextItems);
  }

  Future<void> addOptionalVaccine({
    required String childId,
    required String name,
    required int ageInMonths,
    required String diseases,
    required VaccineAdministration administration,
    required VaccineLocation location,
    required int painLevel,
    required DateTime dueDate,
    required List<String> sideEffects,
    String? notes,
  }) async {
    final now = DateTime.now().toIso8601String();
    final entry = VaccineEntry(
      id: 'vaccine-${DateTime.now().microsecondsSinceEpoch}',
      childId: childId,
      name: name.trim(),
      ageInMonths: ageInMonths,
      diseases: diseases.trim(),
      administration: administration,
      sideEffects: sideEffects,
      location: location,
      painLevel: painLevel,
      dueDate: dueDate,
      createdAt: now,
      lastModified: now,
      isOptional: true,
      notes: _normalizedNotes(notes),
    );

    final nextItems = [..._vaccines, entry];
    _vaccines = nextItems;
    notifyListeners();
    await _vaccineRepository.saveVaccines(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> toggleDevelopmentMilestone({
    required String childId,
    required String milestoneId,
  }) async {
    final index = _developmentMilestones.indexWhere(
      (item) => item.childId == childId && item.milestoneId == milestoneId,
    );
    if (index == -1) {
      return;
    }

    final current = _developmentMilestones[index];
    final updated = current.copyWith(
      isCompleted: !current.isCompleted,
      completedAt: current.isCompleted ? null : DateTime.now(),
      clearCompletedAt: current.isCompleted,
      lastModified: DateTime.now(),
    );

    final nextItems = [..._developmentMilestones];
    nextItems[index] = updated;
    _developmentMilestones = nextItems;
    notifyListeners();
    await _developmentRepository.saveMilestones(nextItems);
  }

  Future<void> updateDevelopmentNotes({
    required String childId,
    required String milestoneId,
    required String notes,
  }) async {
    final index = _developmentMilestones.indexWhere(
      (item) => item.childId == childId && item.milestoneId == milestoneId,
    );
    if (index == -1) {
      return;
    }

    final updated = _developmentMilestones[index].copyWith(
      notes: _normalizedNotes(notes),
      lastModified: DateTime.now(),
    );

    final nextItems = [..._developmentMilestones];
    nextItems[index] = updated;
    _developmentMilestones = nextItems;
    notifyListeners();
    await _developmentRepository.saveMilestones(nextItems);
  }

  Future<void> toggleTooth({
    required String childId,
    required String toothId,
    String? notes,
  }) async {
    final existing = toothRecordForChild(childId, toothId);
    if (existing == null) {
      final now = DateTime.now();
      final entry = ChildToothEntry(
        id: 'tooth-${DateTime.now().microsecondsSinceEpoch}',
        childId: childId,
        toothId: toothId,
        isEmerged: true,
        emergedAt: now,
        notes: _normalizedNotes(notes),
        createdAt: now,
        lastModified: now,
      );
      final nextItems = [..._childTeeth, entry];
      _childTeeth = nextItems;
      notifyListeners();
      await _teethingRepository.saveChildTeeth(nextItems);
      return;
    }

    final index = _childTeeth.indexWhere((item) => item.id == existing.id);
    if (index == -1) {
      return;
    }

    final updated = existing.copyWith(
      isEmerged: !existing.isEmerged,
      emergedAt: existing.isEmerged ? null : DateTime.now(),
      clearEmergedAt: existing.isEmerged,
      notes: _normalizedNotes(notes) ?? existing.notes,
      lastModified: DateTime.now(),
    );

    final nextItems = [..._childTeeth];
    nextItems[index] = updated;
    _childTeeth = nextItems;
    notifyListeners();
    await _teethingRepository.saveChildTeeth(nextItems);
  }

  Future<void> updateToothDate({
    required String childId,
    required String toothId,
    required DateTime emergedAt,
  }) async {
    final existing = toothRecordForChild(childId, toothId);
    if (existing == null) {
      return;
    }
    final index = _childTeeth.indexWhere((item) => item.id == existing.id);
    if (index == -1) {
      return;
    }
    final updated = existing.copyWith(
      isEmerged: true,
      emergedAt: emergedAt,
      lastModified: DateTime.now(),
    );
    final nextItems = [..._childTeeth];
    nextItems[index] = updated;
    _childTeeth = nextItems;
    notifyListeners();
    await _teethingRepository.saveChildTeeth(nextItems);
  }

  Future<void> startDiversification(String childId) async {
    final now = DateTime.now();
    final index = _diversificationRecords.indexWhere(
      (item) => item.childId == childId,
    );
    final nextItems = [..._diversificationRecords];
    if (index == -1) {
      nextItems.add(
        DiversificationRecord(
          childId: childId,
          startedAt: now,
          lastModified: now,
        ),
      );
    } else {
      nextItems[index] = nextItems[index].copyWith(
        startedAt: now,
        lastModified: now,
      );
    }

    _diversificationRecords = nextItems;
    notifyListeners();
    await _diversificationRepository.saveRecords(nextItems);
  }

  Future<void> addDiversificationFood({
    required String childId,
    required String name,
    required String category,
    required FoodStage stage,
    List<String> allergens = const [],
    String? notes,
  }) async {
    final now = DateTime.now();
    final entry = DiversificationFoodEntry(
      id: 'food-${DateTime.now().microsecondsSinceEpoch}',
      childId: childId,
      name: name.trim(),
      category: category.trim(),
      stage: stage,
      introducedAt: now,
      allergens: allergens,
      notes: _normalizedNotes(notes),
      liked: false,
      rejected: false,
      lastModified: now,
    );

    final nextItems = [..._diversificationFoods, entry];
    _diversificationFoods = nextItems;
    notifyListeners();
    await _diversificationRepository.saveFoods(nextItems);
  }

  Future<void> updateDiversificationFood({
    required String id,
    required String name,
    required String category,
    required FoodStage stage,
    List<String> allergens = const [],
    String? notes,
  }) async {
    final index = _diversificationFoods.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final updated = _diversificationFoods[index].copyWith(
      name: name.trim(),
      category: category.trim(),
      stage: stage,
      allergens: allergens,
      notes: _normalizedNotes(notes),
      lastModified: DateTime.now(),
    );

    final nextItems = [..._diversificationFoods];
    nextItems[index] = updated;
    _diversificationFoods = nextItems;
    notifyListeners();
    await _diversificationRepository.saveFoods(nextItems);
  }

  Future<void> markFoodLiked(String id) async {
    final index = _diversificationFoods.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final updated = _diversificationFoods[index].copyWith(
      liked: true,
      rejected: false,
      lastTried: DateTime.now(),
      lastModified: DateTime.now(),
    );
    final nextItems = [..._diversificationFoods];
    nextItems[index] = updated;
    _diversificationFoods = nextItems;
    notifyListeners();
    await _diversificationRepository.saveFoods(nextItems);
  }

  Future<void> markFoodRejected(String id) async {
    final index = _diversificationFoods.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final updated = _diversificationFoods[index].copyWith(
      liked: false,
      rejected: true,
      lastTried: DateTime.now(),
      lastModified: DateTime.now(),
    );
    final nextItems = [..._diversificationFoods];
    nextItems[index] = updated;
    _diversificationFoods = nextItems;
    notifyListeners();
    await _diversificationRepository.saveFoods(nextItems);
  }

  Future<void> deleteDiversificationFood(String id) async {
    final nextItems = _diversificationFoods
        .where((item) => item.id != id)
        .toList(growable: false);
    _diversificationFoods = nextItems;
    notifyListeners();
    await _diversificationRepository.saveFoods(nextItems);
  }

  Future<void> updateVaccine({
    required String id,
    required String name,
    required int ageInMonths,
    required String diseases,
    required VaccineAdministration administration,
    required VaccineLocation location,
    required int painLevel,
    required DateTime dueDate,
    required List<String> sideEffects,
    String? notes,
  }) async {
    final index = _vaccines.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final updated = _vaccines[index].copyWith(
      name: name.trim(),
      ageInMonths: ageInMonths,
      diseases: diseases.trim(),
      administration: administration,
      location: location,
      painLevel: painLevel,
      dueDate: dueDate,
      sideEffects: sideEffects,
      notes: _normalizedNotes(notes),
      lastModified: DateTime.now().toIso8601String(),
    );

    final nextItems = [..._vaccines];
    nextItems[index] = updated;
    _vaccines = nextItems;
    notifyListeners();
    await _vaccineRepository.saveVaccines(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> setVaccineCompleted({
    required String id,
    required DateTime completedAt,
  }) async {
    final index = _vaccines.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final updated = _vaccines[index].copyWith(
      completedAt: completedAt,
      lastModified: DateTime.now().toIso8601String(),
    );

    final nextItems = [..._vaccines];
    nextItems[index] = updated;
    _vaccines = nextItems;
    notifyListeners();
    await _vaccineRepository.saveVaccines(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> markVaccinePending(String id) async {
    final index = _vaccines.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final updated = _vaccines[index].copyWith(
      clearCompletedAt: true,
      lastModified: DateTime.now().toIso8601String(),
    );

    final nextItems = [..._vaccines];
    nextItems[index] = updated;
    _vaccines = nextItems;
    notifyListeners();
    await _vaccineRepository.saveVaccines(nextItems);
    await _rescheduleNotifications();
  }

  Future<void> deleteVaccine(String id) async {
    final nextItems =
        _vaccines.where((item) => item.id != id).toList(growable: false);
    _vaccines = nextItems;
    notifyListeners();
    await _vaccineRepository.saveVaccines(nextItems);
  }

  Future<void> updateMeasurement({
    required String id,
    required MeasurementType type,
    required double baseValue,
    required DateTime date,
    String? notes,
  }) async {
    final index = _measurements.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final current = _measurements[index];
    final child = _children.cast<Child?>().firstWhere(
          (item) => item?.id == current.childId,
          orElse: () => activeChild,
        );
    final ageInMonths = child == null
        ? current.ageInMonths
        : _calculateAgeInMonths(child.birthDate, date);

    final updated = current.copyWith(
      type: type,
      value: baseValue,
      date: date,
      notes: _normalizedNotes(notes),
      ageInMonths: ageInMonths,
      percentile: null,
      zScore: null,
      interpretation: null,
    );

    final nextItems = [..._measurements];
    nextItems[index] = updated;
    _measurements = nextItems;
    notifyListeners();
    await _measurementRepository.saveMeasurements(nextItems);
  }

  Future<void> deleteMeasurement(String id) async {
    final nextItems =
        _measurements.where((item) => item.id != id).toList(growable: false);
    _measurements = nextItems;
    notifyListeners();
    await _measurementRepository.saveMeasurements(nextItems);
  }

  Future<void> updatePreferences(AppPreferences preferences) async {
    _preferences = preferences;
    notifyListeners();
    await _appPreferencesRepository.savePreferences(preferences);
    await _rescheduleNotifications();
  }

  Future<void> resetPreferences() {
    return updatePreferences(AppPreferences.defaults());
  }

  Future<void> addUsefulNumber({
    required String title,
    required String number,
    required UsefulNumberCategory category,
    required UsefulNumberAccent accent,
  }) async {
    final item = UsefulNumber(
      id: 'useful-${DateTime.now().microsecondsSinceEpoch}',
      title: title.trim(),
      number: number.trim(),
      category: category,
      accent: accent,
      isCustom: true,
      createdAt: DateTime.now(),
    );
    final nextItems = [item, ..._usefulNumbers];
    _usefulNumbers = nextItems;
    notifyListeners();
    await _usefulNumberRepository.saveUsefulNumbers(nextItems);
  }

  Future<void> updateUsefulNumber({
    required String id,
    required String title,
    required String number,
    required UsefulNumberCategory category,
    required UsefulNumberAccent accent,
  }) async {
    final index = _usefulNumbers.indexWhere((item) => item.id == id);
    if (index == -1) {
      return;
    }

    final updated = _usefulNumbers[index].copyWith(
      title: title.trim(),
      number: number.trim(),
      category: category,
      accent: accent,
    );
    final nextItems = [..._usefulNumbers];
    nextItems[index] = updated;
    _usefulNumbers = nextItems;
    notifyListeners();
    await _usefulNumberRepository.saveUsefulNumbers(nextItems);
  }

  Future<void> deleteUsefulNumber(String id) async {
    final nextItems =
        _usefulNumbers.where((item) => item.id != id).toList(growable: false);
    _usefulNumbers = nextItems;
    notifyListeners();
    await _usefulNumberRepository.saveUsefulNumbers(nextItems);
  }

  Future<String> exportBackupJson() {
    return _backupService.exportBackupJson();
  }

  Future<void> importBackupJson(String rawJson) async {
    await _backupService.importBackupJson(rawJson);
  }

  Future<bool> signInToDrive() async {
    final result = await _googleDriveSyncService.signIn();
    notifyListeners();
    return result;
  }

  Future<void> signOutFromDrive() async {
    await _googleDriveSyncService.signOut();
    notifyListeners();
  }

  Future<bool> uploadBackupToDrive() async {
    final result = await _googleDriveSyncService.uploadBackup();
    notifyListeners();
    return result;
  }

  Future<bool> restoreBackupFromDrive() async {
    final result = await _googleDriveSyncService.restoreFromDrive();
    notifyListeners();
    return result;
  }

  String? _resolveActiveChildId(List<Child> children, String? storedId) {
    if (children.isEmpty) {
      return null;
    }

    for (final child in children) {
      if (child.id == storedId) {
        return child.id;
      }
    }

    return children.first.id;
  }

  List<VaccineEntry> _seedVaccinesForChildren(List<Child> children) {
    final now = DateTime.now().toIso8601String();
    return children.expand((child) {
      return vaccineSeedTemplates.map((template) {
        final dueDate = DateTime(
          child.birthDate.year,
          child.birthDate.month + template.ageInMonths,
          child.birthDate.day,
        );
        return VaccineEntry(
          id: '${child.id}-${template.id}',
          childId: child.id,
          name: template.name,
          ageInMonths: template.ageInMonths,
          diseases: template.diseases,
          administration: template.administration,
          sideEffects: template.sideEffects,
          location: template.location,
          painLevel: template.painLevel,
          dueDate: dueDate,
          createdAt: now,
          lastModified: now,
          isOptional: template.isOptional,
        );
      });
    }).toList(growable: false);
  }

  (List<DiversificationFoodEntry>, List<DiversificationRecord>)
      _seedDiversificationForChildren(List<Child> children) {
    final now = DateTime.now();
    final foods = <DiversificationFoodEntry>[];
    final records = <DiversificationRecord>[];

    for (final child in children) {
      final ageMonths = _calculateAgeInMonths(child.birthDate, now);
      if (ageMonths >= 6) {
        records.add(
          DiversificationRecord(
            childId: child.id,
            startedAt: DateTime(
              child.birthDate.year,
              child.birthDate.month + 6,
              child.birthDate.day,
            ),
            lastModified: now,
          ),
        );
      }

      final templates = diversificationSeedTemplates[child.id] ?? const [];
      for (final template in templates) {
        foods.add(
          DiversificationFoodEntry(
            id: '${child.id}-${template.name.toLowerCase().replaceAll(' ', '-')}',
            childId: child.id,
            name: template.name,
            category: template.category,
            stage: template.stage,
            introducedAt: now.subtract(Duration(days: 7 + foods.length)),
            allergens: template.allergens,
            notes: template.notes,
            liked: template.liked,
            rejected: template.rejected,
            lastTried: now.subtract(Duration(days: foods.length)),
            lastModified: now,
          ),
        );
      }
    }

    return (foods, records);
  }

  List<ChildToothEntry> _seedTeethingForChildren(List<Child> children) {
    final now = DateTime.now();
    final items = <ChildToothEntry>[];
    for (final child in children) {
      final seededToothIds = seedTeethByChild[child.id] ?? const <String>[];
      for (var index = 0; index < seededToothIds.length; index++) {
        items.add(
          ChildToothEntry(
            id: '${child.id}-${seededToothIds[index]}',
            childId: child.id,
            toothId: seededToothIds[index],
            isEmerged: true,
            emergedAt: now.subtract(Duration(days: index * 18 + 12)),
            createdAt: now.subtract(Duration(days: index * 18 + 12)),
            lastModified: now,
          ),
        );
      }
    }
    return items;
  }

  List<ChildMilestoneEntry> _seedDevelopmentMilestones(List<Child> children) {
    final now = DateTime.now();
    return children.expand((child) {
      return developmentMilestones.map((milestone) {
        final isCompleted = _calculateAgeInMonths(child.birthDate, now) >=
                milestone.ageMonths &&
            milestone.ageMonths <= 9;
        return ChildMilestoneEntry(
          id: '${child.id}-${milestone.id}',
          childId: child.id,
          milestoneId: milestone.id,
          isCompleted: isCompleted,
          completedAt:
              isCompleted ? now.subtract(const Duration(days: 7)) : null,
          createdAt: now,
          lastModified: now,
          notes: isCompleted ? 'Atins in perioada de referinta.' : null,
        );
      });
    }).toList(growable: false);
  }

  int _calculateAgeInMonths(DateTime birthDate, DateTime measurementDate) {
    final monthDelta = (measurementDate.year - birthDate.year) * 12 +
        measurementDate.month -
        birthDate.month;
    return monthDelta < 0 ? 0 : monthDelta;
  }

  DateTime? calculateNextDoseTime(Treatment treatment) {
    final doses = dosesForTreatment(treatment.id);
    final lastDose = doses.isEmpty ? null : doses.first;

    if (lastDose == null) {
      final startDate = DateTime.tryParse(treatment.startDate);
      if (startDate == null) {
        return null;
      }
      if (startDate.isAfter(DateTime.now())) {
        return startDate;
      }
    }

    final baseTime = lastDose == null
        ? DateTime.tryParse(treatment.startDate)
        : DateTime.tryParse(lastDose.takenAt);
    if (baseTime == null) {
      return null;
    }

    final nextDose = DateTime.fromMillisecondsSinceEpoch(
      baseTime.millisecondsSinceEpoch,
    );

    switch (treatment.frequency) {
      case TreatmentFrequency.once:
        return null;
      case TreatmentFrequency.daily:
        return nextDose.add(const Duration(days: 1));
      case TreatmentFrequency.twiceDaily:
        return nextDose.add(const Duration(hours: 12));
      case TreatmentFrequency.threeTimesDaily:
        return nextDose.add(const Duration(hours: 8));
      case TreatmentFrequency.fourTimesDaily:
      case TreatmentFrequency.every6h:
        return nextDose.add(const Duration(hours: 6));
      case TreatmentFrequency.every8h:
        return nextDose.add(const Duration(hours: 8));
      case TreatmentFrequency.every12h:
        return nextDose.add(const Duration(hours: 12));
      case TreatmentFrequency.weekly:
        return nextDose.add(const Duration(days: 7));
      case TreatmentFrequency.custom:
        if (treatment.customMinutes == null) {
          return null;
        }
        return nextDose.add(Duration(minutes: treatment.customMinutes!));
      case TreatmentFrequency.asNeeded:
        return null;
    }
  }

  Future<bool> requestNotificationPermission() {
    return _notificationService.requestPermission();
  }

  Future<bool> areNotificationsEnabled() {
    return _notificationService.areNotificationsEnabled();
  }

  Future<void> sendTestNotification() {
    return _notificationService.showTestNotification();
  }

  Future<void> _rescheduleNotifications() async {
    if (!_isReady || !_notificationService.isAvailable) {
      return;
    }

    await _notificationService.cancelAllScheduled();
    final now = DateTime.now();
    var scheduledCount = 0;

    if (_preferences.breastfeedingNotificationIntervalMinutes > 0) {
      for (final child in _children) {
        final latest = latestFeedingForChild(child.id);
        if (latest == null) {
          continue;
        }
        final reminderAt = latest.occurredAt.add(
          Duration(
            minutes: _preferences.breastfeedingNotificationIntervalMinutes,
          ),
        );
        if (reminderAt.isAfter(now)) {
          await _notificationService.scheduleFeedingReminder(
            childId: child.id,
            childName: child.name,
            at: reminderAt,
          );
          scheduledCount++;
        }
      }
    }

    if (_preferences.medicationNotificationsEnabled) {
      for (final treatment in _treatments) {
        if (scheduledCount >= 60 ||
            treatment.status != TreatmentStatus.active) {
          continue;
        }
        final child = _childById(treatment.childId);
        final nextDoseTime = calculateNextDoseTime(treatment);
        if (child == null ||
            nextDoseTime == null ||
            nextDoseTime.isBefore(now)) {
          continue;
        }
        final reminderAt = nextDoseTime.subtract(
          Duration(minutes: _preferences.medicationNotificationMinutesBefore),
        );
        await _notificationService.scheduleTreatmentReminder(
          treatmentId: treatment.id,
          childName: child.name,
          medicineName: treatment.medicineName,
          dosage: treatment.dosage,
          at: reminderAt.isAfter(now) ? reminderAt : nextDoseTime,
        );
        scheduledCount++;
      }
    }

    final futureVaccines = _vaccines
        .where((item) => !item.isDone && item.dueDate.isAfter(now))
        .toList(growable: false)
      ..sort((left, right) => left.dueDate.compareTo(right.dueDate));
    for (final vaccine in futureVaccines.take(20)) {
      if (scheduledCount >= 60) {
        break;
      }
      final child = _childById(vaccine.childId);
      if (child == null) {
        continue;
      }
      final dueAt = DateTime(
        vaccine.dueDate.year,
        vaccine.dueDate.month,
        vaccine.dueDate.day,
        9,
      );
      final weekBefore = dueAt.subtract(const Duration(days: 7));
      if (weekBefore.isAfter(now)) {
        await _notificationService.scheduleVaccineReminder(
          vaccineId: vaccine.id,
          childName: child.name,
          vaccineName: vaccine.name,
          dueDate: vaccine.dueDate,
          at: weekBefore,
          dueToday: false,
        );
        scheduledCount++;
      }
      if (dueAt.isAfter(now) && scheduledCount < 60) {
        await _notificationService.scheduleVaccineReminder(
          vaccineId: vaccine.id,
          childName: child.name,
          vaccineName: vaccine.name,
          dueDate: vaccine.dueDate,
          at: dueAt,
          dueToday: true,
        );
        scheduledCount++;
      }
    }

    final inventoryAt = _nextNotificationMorning(now);
    for (final medicine in _medicines) {
      if (scheduledCount >= 60) {
        break;
      }
      final daysUntilExpiry = medicine.daysUntilExpiry(now);
      if (!medicine.isLowStock() &&
          medicine.status != MedicineStatus.expired &&
          (daysUntilExpiry == null || daysUntilExpiry > 3)) {
        continue;
      }
      await _notificationService.scheduleInventoryReminder(
        key: 'medicine:${medicine.id}',
        title: 'Verifica medicamentul',
        body:
            '${medicine.name}: stoc ${medicine.quantity.toStringAsFixed(0)} ${medicine.unit.label}.',
        at: inventoryAt.add(Duration(minutes: scheduledCount)),
      );
      scheduledCount++;
    }

    for (final item in _diaperStock) {
      if (scheduledCount >= 60) {
        break;
      }
      if (item.status() == DiaperStockStatus.ok) {
        continue;
      }
      await _notificationService.scheduleInventoryReminder(
        key: 'diaper:${item.id}',
        title: 'Stoc scutece redus',
        body:
            '${item.displayBrand} ${item.size.label}: ${item.stockCount} ramase.',
        at: inventoryAt.add(Duration(minutes: scheduledCount)),
      );
      scheduledCount++;
    }

    for (final lot in _formulaLots) {
      if (scheduledCount >= 60) {
        break;
      }
      final daysLeft = lot.avgDailyUsage <= 0
          ? null
          : (lot.stockCount / lot.avgDailyUsage).ceil();
      if (lot.stockCount > 0 && (daysLeft == null || daysLeft > 5)) {
        continue;
      }
      await _notificationService.scheduleInventoryReminder(
        key: 'formula:${lot.id}',
        title: 'Stoc lapte praf redus',
        body: '${lot.brand}: ${lot.stockCount} portii ramase.',
        at: inventoryAt.add(Duration(minutes: scheduledCount)),
      );
      scheduledCount++;
    }
  }

  DateTime _nextNotificationMorning(DateTime now) {
    var candidate = DateTime(now.year, now.month, now.day, 9, 30);
    if (!candidate.isAfter(now)) {
      candidate = candidate.add(const Duration(days: 1));
    }
    return candidate;
  }

  Child? _childById(String id) {
    for (final child in _children) {
      if (child.id == id) {
        return child;
      }
    }
    return null;
  }

  String? _normalizedNotes(String? value) {
    if (value == null) {
      return null;
    }

    final trimmed = value.trim();
    return trimmed.isEmpty ? null : trimmed;
  }

  @override
  void dispose() {
    _googleDriveSyncService.dispose();
    super.dispose();
  }
}

class TreatmentDoseInfo {
  const TreatmentDoseInfo({
    required this.treatment,
    required this.nextDoseTime,
  });

  final Treatment treatment;
  final DateTime nextDoseTime;
}
