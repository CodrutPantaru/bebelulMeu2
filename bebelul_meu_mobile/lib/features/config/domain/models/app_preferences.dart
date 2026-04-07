enum WeightUnit { g, lb }

enum LengthUnit { cm, inch }

enum BreastfeedingVolumeMode { time, age, blend, custom }

class AppPreferences {
  const AppPreferences({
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
    return AppPreferences(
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
