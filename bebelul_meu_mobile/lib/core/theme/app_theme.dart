import 'package:flutter/material.dart';

enum AppThemeVariant {
  softPastel,
  oceanTriplet,
}

extension AppThemeVariantX on AppThemeVariant {
  String get label => switch (this) {
        AppThemeVariant.softPastel => 'Soft',
        AppThemeVariant.oceanTriplet => 'Ocean',
      };
}

@immutable
class DashboardPalette extends ThemeExtension<DashboardPalette> {
  const DashboardPalette({
    required this.variant,
    required this.surface,
    required this.surfaceBorder,
    required this.surfaceShadow,
    required this.textPrimary,
    required this.textSecondary,
    required this.backgroundGradient,
    required this.primary,
    required this.primarySoft,
    required this.primaryGradient,
    required this.secondary,
    required this.secondarySoft,
    required this.secondaryGradient,
    required this.tertiary,
    required this.tertiarySoft,
    required this.tertiaryGradient,
    required this.headerIcon,
    required this.profileIcon,
    required this.profileStatus,
    required this.brandAccent,
    required this.resourcesGradient,
    required this.resourcesBorder,
    required this.resourcesTitle,
    required this.resourcesSubtitle,
    required this.sectionDot,
    required this.addButtonFill,
    required this.addButtonBorder,
    required this.addButtonText,
    required this.mutedSurface,
    required this.mutedBorder,
    required this.mutedForeground,
    required this.proBadgeGradient,
    required this.proBadgeText,
    required this.warning,
    required this.warningSoft,
    required this.warningBorder,
    required this.success,
    required this.successSoft,
    required this.successBorder,
    required this.danger,
    required this.dangerSoft,
    required this.infoMaleGradient,
    required this.infoMaleBorder,
    required this.infoFemaleGradient,
    required this.infoFemaleBorder,
    required this.maleAvatarGradient,
    required this.maleAvatarBorder,
    required this.femaleAvatarGradient,
    required this.femaleAvatarBorder,
    required this.editButtonGradient,
  });

  final AppThemeVariant variant;
  final Color surface;
  final Color surfaceBorder;
  final Color surfaceShadow;
  final Color textPrimary;
  final Color textSecondary;
  final List<Color> backgroundGradient;
  final Color primary;
  final Color primarySoft;
  final List<Color> primaryGradient;
  final Color secondary;
  final Color secondarySoft;
  final List<Color> secondaryGradient;
  final Color tertiary;
  final Color tertiarySoft;
  final List<Color> tertiaryGradient;
  final Color headerIcon;
  final Color profileIcon;
  final Color profileStatus;
  final Color brandAccent;
  final List<Color> resourcesGradient;
  final Color resourcesBorder;
  final Color resourcesTitle;
  final Color resourcesSubtitle;
  final Color sectionDot;
  final Color addButtonFill;
  final Color addButtonBorder;
  final Color addButtonText;
  final Color mutedSurface;
  final Color mutedBorder;
  final Color mutedForeground;
  final List<Color> proBadgeGradient;
  final Color proBadgeText;
  final Color warning;
  final Color warningSoft;
  final Color warningBorder;
  final Color success;
  final Color successSoft;
  final Color successBorder;
  final Color danger;
  final Color dangerSoft;
  final List<Color> infoMaleGradient;
  final Color infoMaleBorder;
  final List<Color> infoFemaleGradient;
  final Color infoFemaleBorder;
  final List<Color> maleAvatarGradient;
  final Color maleAvatarBorder;
  final List<Color> femaleAvatarGradient;
  final Color femaleAvatarBorder;
  final List<Color> editButtonGradient;

  factory DashboardPalette.softPastel() {
    return const DashboardPalette(
      variant: AppThemeVariant.softPastel,
      surface: Colors.white,
      surfaceBorder: Color(0xFFE2F2FF),
      surfaceShadow: Color(0x140F172A),
      textPrimary: Color(0xFF0F172A),
      textSecondary: Color(0xFF64748B),
      backgroundGradient: [
        Color(0xFFF6FBFF),
        Color(0xFFFFFFFF),
        Color(0xFFFCF8FF)
      ],
      primary: Color(0xFF2563EB),
      primarySoft: Color(0xFFE8F2FF),
      primaryGradient: [Color(0xFF3B82F6), Color(0xFF2563EB)],
      secondary: Color(0xFF8B5CF6),
      secondarySoft: Color(0xFFF2E8FF),
      secondaryGradient: [Color(0xFF8B5CF6), Color(0xFF7C3AED)],
      tertiary: Color(0xFF10B981),
      tertiarySoft: Color(0xFFE8FBF4),
      tertiaryGradient: [Color(0xFF34D399), Color(0xFF10B981)],
      headerIcon: Color(0xFF0EA5E9),
      profileIcon: Color(0xFF5B21B6),
      profileStatus: Color(0xFF2DD4BF),
      brandAccent: Color(0xFF3B82F6),
      resourcesGradient: [Color(0xFFF5F0FF), Color(0xFFF2EFFF)],
      resourcesBorder: Color(0xFFB9AEFF),
      resourcesTitle: Color(0xFF312E81),
      resourcesSubtitle: Color(0xFF5B21B6),
      sectionDot: Color(0xFF8B5CF6),
      addButtonFill: Color(0x11D1FAE5),
      addButtonBorder: Color(0xFF10B981),
      addButtonText: Color(0xFF047857),
      mutedSurface: Color(0xFFF0F0F0),
      mutedBorder: Color(0xFFD8D8D8),
      mutedForeground: Color(0xFF6B7280),
      proBadgeGradient: [Color(0xFF991B1B), Color(0xFFD94841)],
      proBadgeText: Color(0xFFFFF3BF),
      warning: Color(0xFFB45309),
      warningSoft: Color(0xFFFFF4CC),
      warningBorder: Color(0xFFF5E08C),
      success: Color(0xFF047857),
      successSoft: Color(0xFFE4FAEF),
      successBorder: Color(0xFFC6F0D9),
      danger: Color(0xFFEF4444),
      dangerSoft: Color(0xFFFFE4E6),
      infoMaleGradient: [Color(0xFFF3F8FF), Color(0xFFE8F2FF)],
      infoMaleBorder: Color(0xFFBFD9FF),
      infoFemaleGradient: [Color(0xFFFDF2F8), Color(0xFFFCE7F3)],
      infoFemaleBorder: Color(0xFFF5C7DD),
      maleAvatarGradient: [Color(0xFF3B82F6), Color(0xFF2563EB)],
      maleAvatarBorder: Color(0xFF93C5FD),
      femaleAvatarGradient: [Color(0xFFF472B6), Color(0xFFDB2777)],
      femaleAvatarBorder: Color(0xFFFBCFE8),
      editButtonGradient: [Color(0xFF3B82F6), Color(0xFF2563EB)],
    );
  }

  factory DashboardPalette.oceanTriplet() {
    return const DashboardPalette(
      variant: AppThemeVariant.oceanTriplet,
      surface: Colors.white,
      surfaceBorder: Color(0xFFD8F3EF),
      surfaceShadow: Color(0x140B1620),
      textPrimary: Color(0xFF0B1620),
      textSecondary: Color(0xFF537184),
      backgroundGradient: [
        Color(0xFFF2FFFC),
        Color(0xFFF8FFFE),
        Color(0xFFF2F9FF)
      ],
      primary: Color(0xFF059669),
      primarySoft: Color(0xFFE6FFF7),
      primaryGradient: [Color(0xFF10B981), Color(0xFF059669)],
      secondary: Color(0xFF0F766E),
      secondarySoft: Color(0xFFE6FFFC),
      secondaryGradient: [Color(0xFF14B8A6), Color(0xFF0F766E)],
      tertiary: Color(0xFF2563EB),
      tertiarySoft: Color(0xFFE7F0FF),
      tertiaryGradient: [Color(0xFF38BDF8), Color(0xFF2563EB)],
      headerIcon: Color(0xFF0F766E),
      profileIcon: Color(0xFF0F766E),
      profileStatus: Color(0xFF10B981),
      brandAccent: Color(0xFF2563EB),
      resourcesGradient: [Color(0xFFE9FFFB), Color(0xFFEAF4FF)],
      resourcesBorder: Color(0xFF9EDFD5),
      resourcesTitle: Color(0xFF115E59),
      resourcesSubtitle: Color(0xFF2563EB),
      sectionDot: Color(0xFF0F766E),
      addButtonFill: Color(0x112CCB9B),
      addButtonBorder: Color(0xFF059669),
      addButtonText: Color(0xFF065F46),
      mutedSurface: Color(0xFFEDEFF2),
      mutedBorder: Color(0xFFD4D8DE),
      mutedForeground: Color(0xFF667085),
      proBadgeGradient: [Color(0xFF115E59), Color(0xFF2563EB)],
      proBadgeText: Color(0xFFE6FFFA),
      warning: Color(0xFFB45309),
      warningSoft: Color(0xFFFFF4CC),
      warningBorder: Color(0xFFF5E08C),
      success: Color(0xFF059669),
      successSoft: Color(0xFFE8FBF4),
      successBorder: Color(0xFFB6ECD5),
      danger: Color(0xFFDC2626),
      dangerSoft: Color(0xFFFFE4E6),
      infoMaleGradient: [Color(0xFFEFFFFA), Color(0xFFE7F4FF)],
      infoMaleBorder: Color(0xFFB6E9DA),
      infoFemaleGradient: [Color(0xFFE9FFFB), Color(0xFFE8F3FF)],
      infoFemaleBorder: Color(0xFFB7E0F5),
      maleAvatarGradient: [Color(0xFF10B981), Color(0xFF0F766E)],
      maleAvatarBorder: Color(0xFF86EFAC),
      femaleAvatarGradient: [Color(0xFF14B8A6), Color(0xFF2563EB)],
      femaleAvatarBorder: Color(0xFF7DD3FC),
      editButtonGradient: [Color(0xFF0F766E), Color(0xFF2563EB)],
    );
  }

  @override
  DashboardPalette copyWith({
    AppThemeVariant? variant,
    Color? surface,
    Color? surfaceBorder,
    Color? surfaceShadow,
    Color? textPrimary,
    Color? textSecondary,
    List<Color>? backgroundGradient,
    Color? primary,
    Color? primarySoft,
    List<Color>? primaryGradient,
    Color? secondary,
    Color? secondarySoft,
    List<Color>? secondaryGradient,
    Color? tertiary,
    Color? tertiarySoft,
    List<Color>? tertiaryGradient,
    Color? headerIcon,
    Color? profileIcon,
    Color? profileStatus,
    Color? brandAccent,
    List<Color>? resourcesGradient,
    Color? resourcesBorder,
    Color? resourcesTitle,
    Color? resourcesSubtitle,
    Color? sectionDot,
    Color? addButtonFill,
    Color? addButtonBorder,
    Color? addButtonText,
    Color? mutedSurface,
    Color? mutedBorder,
    Color? mutedForeground,
    List<Color>? proBadgeGradient,
    Color? proBadgeText,
    Color? warning,
    Color? warningSoft,
    Color? warningBorder,
    Color? success,
    Color? successSoft,
    Color? successBorder,
    Color? danger,
    Color? dangerSoft,
    List<Color>? infoMaleGradient,
    Color? infoMaleBorder,
    List<Color>? infoFemaleGradient,
    Color? infoFemaleBorder,
    List<Color>? maleAvatarGradient,
    Color? maleAvatarBorder,
    List<Color>? femaleAvatarGradient,
    Color? femaleAvatarBorder,
    List<Color>? editButtonGradient,
  }) {
    return DashboardPalette(
      variant: variant ?? this.variant,
      surface: surface ?? this.surface,
      surfaceBorder: surfaceBorder ?? this.surfaceBorder,
      surfaceShadow: surfaceShadow ?? this.surfaceShadow,
      textPrimary: textPrimary ?? this.textPrimary,
      textSecondary: textSecondary ?? this.textSecondary,
      backgroundGradient: backgroundGradient ?? this.backgroundGradient,
      primary: primary ?? this.primary,
      primarySoft: primarySoft ?? this.primarySoft,
      primaryGradient: primaryGradient ?? this.primaryGradient,
      secondary: secondary ?? this.secondary,
      secondarySoft: secondarySoft ?? this.secondarySoft,
      secondaryGradient: secondaryGradient ?? this.secondaryGradient,
      tertiary: tertiary ?? this.tertiary,
      tertiarySoft: tertiarySoft ?? this.tertiarySoft,
      tertiaryGradient: tertiaryGradient ?? this.tertiaryGradient,
      headerIcon: headerIcon ?? this.headerIcon,
      profileIcon: profileIcon ?? this.profileIcon,
      profileStatus: profileStatus ?? this.profileStatus,
      brandAccent: brandAccent ?? this.brandAccent,
      resourcesGradient: resourcesGradient ?? this.resourcesGradient,
      resourcesBorder: resourcesBorder ?? this.resourcesBorder,
      resourcesTitle: resourcesTitle ?? this.resourcesTitle,
      resourcesSubtitle: resourcesSubtitle ?? this.resourcesSubtitle,
      sectionDot: sectionDot ?? this.sectionDot,
      addButtonFill: addButtonFill ?? this.addButtonFill,
      addButtonBorder: addButtonBorder ?? this.addButtonBorder,
      addButtonText: addButtonText ?? this.addButtonText,
      mutedSurface: mutedSurface ?? this.mutedSurface,
      mutedBorder: mutedBorder ?? this.mutedBorder,
      mutedForeground: mutedForeground ?? this.mutedForeground,
      proBadgeGradient: proBadgeGradient ?? this.proBadgeGradient,
      proBadgeText: proBadgeText ?? this.proBadgeText,
      warning: warning ?? this.warning,
      warningSoft: warningSoft ?? this.warningSoft,
      warningBorder: warningBorder ?? this.warningBorder,
      success: success ?? this.success,
      successSoft: successSoft ?? this.successSoft,
      successBorder: successBorder ?? this.successBorder,
      danger: danger ?? this.danger,
      dangerSoft: dangerSoft ?? this.dangerSoft,
      infoMaleGradient: infoMaleGradient ?? this.infoMaleGradient,
      infoMaleBorder: infoMaleBorder ?? this.infoMaleBorder,
      infoFemaleGradient: infoFemaleGradient ?? this.infoFemaleGradient,
      infoFemaleBorder: infoFemaleBorder ?? this.infoFemaleBorder,
      maleAvatarGradient: maleAvatarGradient ?? this.maleAvatarGradient,
      maleAvatarBorder: maleAvatarBorder ?? this.maleAvatarBorder,
      femaleAvatarGradient: femaleAvatarGradient ?? this.femaleAvatarGradient,
      femaleAvatarBorder: femaleAvatarBorder ?? this.femaleAvatarBorder,
      editButtonGradient: editButtonGradient ?? this.editButtonGradient,
    );
  }

  @override
  DashboardPalette lerp(ThemeExtension<DashboardPalette>? other, double t) {
    if (other is! DashboardPalette) {
      return this;
    }

    return other;
  }
}

extension DashboardPaletteContext on BuildContext {
  DashboardPalette get dashboardPalette =>
      Theme.of(this).extension<DashboardPalette>()!;
}

class AppTheme {
  const AppTheme._();

  static ThemeData light(AppThemeVariant variant) {
    final palette = switch (variant) {
      AppThemeVariant.softPastel => DashboardPalette.softPastel(),
      AppThemeVariant.oceanTriplet => DashboardPalette.oceanTriplet(),
    };

    return ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: palette.primary,
        brightness: Brightness.light,
      ),
      scaffoldBackgroundColor: palette.backgroundGradient.first,
      appBarTheme: AppBarTheme(
        centerTitle: false,
        backgroundColor: Colors.transparent,
        foregroundColor: palette.textPrimary,
        elevation: 0,
      ),
      cardTheme: CardThemeData(
        color: palette.surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: BorderSide(color: palette.surfaceBorder),
        ),
      ),
      extensions: [palette],
    );
  }
}
