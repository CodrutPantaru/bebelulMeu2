enum WeightUnit { g, lb }

enum LengthUnit { cm, inch }

enum BreastfeedingVolumeMode { time, age, blend, custom }

class AppPreferences {
  const AppPreferences({
    required this.themeMode,
    required this.themeVariant,
    required this.languageCode,
    required this.weightUnit,
    required this.heightUnit,
    required this.headCircumferenceUnit,
    required this.breastfeedingNotificationIntervalMinutes,
    required this.medicationNotificationMinutesBefore,
    required this.medicationNotificationsEnabled,
    required this.leftBreastFlowRate,
    required this.rightBreastFlowRate,
    required this.breastfeedingVolumeMode,
    required this.customBreastfeedingVolume,
  });

  final String themeMode;
  final String themeVariant;
  final String languageCode;
  final WeightUnit weightUnit;
  final LengthUnit heightUnit;
  final LengthUnit headCircumferenceUnit;
  final int breastfeedingNotificationIntervalMinutes;
  final int medicationNotificationMinutesBefore;
  final bool medicationNotificationsEnabled;
  final int leftBreastFlowRate;
  final int rightBreastFlowRate;
  final BreastfeedingVolumeMode breastfeedingVolumeMode;
  final int customBreastfeedingVolume;

  factory AppPreferences.defaults() {
    return const AppPreferences(
      themeMode: 'system',
      themeVariant: 'softPastel',
      languageCode: 'ro',
      weightUnit: WeightUnit.g,
      heightUnit: LengthUnit.cm,
      headCircumferenceUnit: LengthUnit.cm,
      breastfeedingNotificationIntervalMinutes: 30,
      medicationNotificationMinutesBefore: 5,
      medicationNotificationsEnabled: true,
      leftBreastFlowRate: 22,
      rightBreastFlowRate: 22,
      breastfeedingVolumeMode: BreastfeedingVolumeMode.blend,
      customBreastfeedingVolume: 120,
    );
  }

  AppPreferences copyWith({
    String? themeMode,
    String? themeVariant,
    String? languageCode,
    WeightUnit? weightUnit,
    LengthUnit? heightUnit,
    LengthUnit? headCircumferenceUnit,
    int? breastfeedingNotificationIntervalMinutes,
    int? medicationNotificationMinutesBefore,
    bool? medicationNotificationsEnabled,
    int? leftBreastFlowRate,
    int? rightBreastFlowRate,
    BreastfeedingVolumeMode? breastfeedingVolumeMode,
    int? customBreastfeedingVolume,
  }) {
    return AppPreferences(
      themeMode: themeMode ?? this.themeMode,
      themeVariant: themeVariant ?? this.themeVariant,
      languageCode: languageCode ?? this.languageCode,
      weightUnit: weightUnit ?? this.weightUnit,
      heightUnit: heightUnit ?? this.heightUnit,
      headCircumferenceUnit:
          headCircumferenceUnit ?? this.headCircumferenceUnit,
      breastfeedingNotificationIntervalMinutes:
          breastfeedingNotificationIntervalMinutes ??
              this.breastfeedingNotificationIntervalMinutes,
      medicationNotificationMinutesBefore:
          medicationNotificationMinutesBefore ??
              this.medicationNotificationMinutesBefore,
      medicationNotificationsEnabled:
          medicationNotificationsEnabled ?? this.medicationNotificationsEnabled,
      leftBreastFlowRate: leftBreastFlowRate ?? this.leftBreastFlowRate,
      rightBreastFlowRate: rightBreastFlowRate ?? this.rightBreastFlowRate,
      breastfeedingVolumeMode:
          breastfeedingVolumeMode ?? this.breastfeedingVolumeMode,
      customBreastfeedingVolume:
          customBreastfeedingVolume ?? this.customBreastfeedingVolume,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'themeMode': themeMode,
      'themeVariant': themeVariant,
      'languageCode': languageCode,
      'weightUnit': weightUnit.name,
      'heightUnit': heightUnit.name,
      'headCircumferenceUnit': headCircumferenceUnit.name,
      'breastfeedingNotificationIntervalMinutes':
          breastfeedingNotificationIntervalMinutes,
      'medicationNotificationMinutesBefore':
          medicationNotificationMinutesBefore,
      'medicationNotificationsEnabled': medicationNotificationsEnabled,
      'leftBreastFlowRate': leftBreastFlowRate,
      'rightBreastFlowRate': rightBreastFlowRate,
      'breastfeedingVolumeMode': breastfeedingVolumeMode.name,
      'customBreastfeedingVolume': customBreastfeedingVolume,
    };
  }

  factory AppPreferences.fromMap(Map<String, dynamic> map) {
    final rawThemeMode = map['themeMode'] as String? ?? 'system';
    final rawThemeVariant = map['themeVariant'] as String? ?? 'softPastel';
    final rawLanguageCode = map['languageCode'] as String? ?? 'ro';

    return AppPreferences(
      themeMode: switch (rawThemeMode) {
        'light' || 'dark' || 'system' => rawThemeMode,
        _ => 'system',
      },
      themeVariant: switch (rawThemeVariant) {
        'softPastel' || 'oceanTriplet' => rawThemeVariant,
        _ => 'softPastel',
      },
      languageCode: switch (rawLanguageCode) {
        'ro' ||
        'en' ||
        'it' ||
        'fr' ||
        'es' ||
        'de' ||
        'nl' ||
        'pl' ||
        'pt' =>
          rawLanguageCode,
        _ => 'ro',
      },
      weightUnit: WeightUnit.values.byName(
        map['weightUnit'] as String? ?? WeightUnit.g.name,
      ),
      heightUnit: LengthUnit.values.byName(
        map['heightUnit'] as String? ?? LengthUnit.cm.name,
      ),
      headCircumferenceUnit: LengthUnit.values.byName(
        map['headCircumferenceUnit'] as String? ?? LengthUnit.cm.name,
      ),
      breastfeedingNotificationIntervalMinutes:
          map['breastfeedingNotificationIntervalMinutes'] as int? ?? 30,
      medicationNotificationMinutesBefore:
          map['medicationNotificationMinutesBefore'] as int? ?? 5,
      medicationNotificationsEnabled:
          map['medicationNotificationsEnabled'] as bool? ?? true,
      leftBreastFlowRate: map['leftBreastFlowRate'] as int? ?? 22,
      rightBreastFlowRate: map['rightBreastFlowRate'] as int? ?? 22,
      breastfeedingVolumeMode: BreastfeedingVolumeMode.values.byName(
        map['breastfeedingVolumeMode'] as String? ??
            BreastfeedingVolumeMode.blend.name,
      ),
      customBreastfeedingVolume:
          map['customBreastfeedingVolume'] as int? ?? 120,
    );
  }
}
