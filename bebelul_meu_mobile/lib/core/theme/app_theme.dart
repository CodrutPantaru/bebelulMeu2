import 'package:flutter/material.dart';

enum AppThemeVariant {
  softPastel,
  oceanTriplet,
}

extension AppThemeVariantX on AppThemeVariant {
  String get storageValue => switch (this) {
        AppThemeVariant.softPastel => 'softPastel',
        AppThemeVariant.oceanTriplet => 'oceanTriplet',
      };

  String get label => switch (this) {
        AppThemeVariant.softPastel => 'Pastel',
        AppThemeVariant.oceanTriplet => 'Ocean',
      };
}

AppThemeVariant appThemeVariantFromStorageValue(String value) {
  return switch (value) {
    'oceanTriplet' => AppThemeVariant.oceanTriplet,
    _ => AppThemeVariant.softPastel,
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

  factory DashboardPalette.softPastel(
      {Brightness brightness = Brightness.light}) {
    final isDark = brightness == Brightness.dark;
    if (isDark) {
      return const DashboardPalette(
        variant: AppThemeVariant.softPastel,
        surface: Color(0xFF142235),
        surfaceBorder: Color(0xFF263A55),
        surfaceShadow: Color(0x66040A13),
        textPrimary: Color(0xFFF4F8FF),
        textSecondary: Color(0xFFAAB8CE),
        backgroundGradient: [
          Color(0xFF07111F),
          Color(0xFF0F1D2F),
          Color(0xFF102A33),
        ],
        primary: Color(0xFF39BCD0),
        primarySoft: Color(0xFF153B48),
        primaryGradient: [Color(0xFF42D3E6), Color(0xFF169CAF)],
        secondary: Color(0xFFA395FF),
        secondarySoft: Color(0xFF2D2854),
        secondaryGradient: [Color(0xFFB9AFFF), Color(0xFF7A68E8)],
        tertiary: Color(0xFF72D5A2),
        tertiarySoft: Color(0xFF163E31),
        tertiaryGradient: [Color(0xFF86E5B5), Color(0xFF36B979)],
        headerIcon: Color(0xFF54D3E4),
        profileIcon: Color(0xFF123044),
        profileStatus: Color(0xFF7DD3FC),
        brandAccent: Color(0xFF46C5D4),
        resourcesGradient: [Color(0xFF192A3C), Color(0xFF172F28)],
        resourcesBorder: Color(0xFF2A5A5C),
        resourcesTitle: Color(0xFFE7F8F6),
        resourcesSubtitle: Color(0xFF9CDDD7),
        sectionDot: Color(0xFF43B8C8),
        addButtonFill: Color(0xFF123E4A),
        addButtonBorder: Color(0xFF43B8C8),
        addButtonText: Color(0xFFEAFBFF),
        mutedSurface: Color(0xFF1A283A),
        mutedBorder: Color(0xFF31445C),
        mutedForeground: Color(0xFF8EA0B8),
        proBadgeGradient: [Color(0xFF1E5B63), Color(0xFF37B8CA)],
        proBadgeText: Color(0xFFEAFBFF),
        warning: Color(0xFFFFA761),
        warningSoft: Color(0xFF432B1A),
        warningBorder: Color(0xFF684125),
        success: Color(0xFF6BD49B),
        successSoft: Color(0xFF183B2E),
        successBorder: Color(0xFF2D624A),
        danger: Color(0xFFFF7A73),
        dangerSoft: Color(0xFF482426),
        infoMaleGradient: [Color(0xFF182A3C), Color(0xFF112F3A)],
        infoMaleBorder: Color(0xFF284B61),
        infoFemaleGradient: [Color(0xFF2C243D), Color(0xFF1B3040)],
        infoFemaleBorder: Color(0xFF55406A),
        maleAvatarGradient: [Color(0xFF46C5D4), Color(0xFF2A8BA4)],
        maleAvatarBorder: Color(0xFF6EE7F5),
        femaleAvatarGradient: [Color(0xFFFF9ACD), Color(0xFFA395FF)],
        femaleAvatarBorder: Color(0xFFFFC4E2),
        editButtonGradient: [Color(0xFF42D3E6), Color(0xFF1C9CB0)],
      );
    }

    return const DashboardPalette(
      variant: AppThemeVariant.softPastel,
      surface: Color(0xFFFFFFFF),
      surfaceBorder: Color(0xFFE6EEF7),
      surfaceShadow: Color(0x1A18324D),
      textPrimary: Color(0xFF102544),
      textSecondary: Color(0xFF64748B),
      backgroundGradient: [
        Color(0xFFF8FCFF),
        Color(0xFFFFFDF9),
        Color(0xFFF6FBFA),
      ],
      primary: Color(0xFF27A9BA),
      primarySoft: Color(0xFFE9F8FA),
      primaryGradient: [Color(0xFF3FC4D3), Color(0xFF168FA3)],
      secondary: Color(0xFF7E69E8),
      secondarySoft: Color(0xFFF1EDFF),
      secondaryGradient: [Color(0xFF9584F1), Color(0xFF6D59D7)],
      tertiary: Color(0xFF4FB783),
      tertiarySoft: Color(0xFFEAF8F1),
      tertiaryGradient: [Color(0xFF76D7A2), Color(0xFF35A66F)],
      headerIcon: Color(0xFF2CAFC1),
      profileIcon: Color(0xFF102544),
      profileStatus: Color(0xFF24B7C7),
      brandAccent: Color(0xFF25A2B5),
      resourcesGradient: [Color(0xFFEFF9EF), Color(0xFFF7F3E5)],
      resourcesBorder: Color(0xFFDCEBC7),
      resourcesTitle: Color(0xFF1F7A45),
      resourcesSubtitle: Color(0xFF55705E),
      sectionDot: Color(0xFF27A9BA),
      addButtonFill: Color(0xFFEAFBFF),
      addButtonBorder: Color(0xFF27A9BA),
      addButtonText: Color(0xFF13879A),
      mutedSurface: Color(0xFFF4F7FB),
      mutedBorder: Color(0xFFE1E7F0),
      mutedForeground: Color(0xFF7B8799),
      proBadgeGradient: [Color(0xFF0F8B9D), Color(0xFF31C2D2)],
      proBadgeText: Color(0xFFFFFFFF),
      warning: Color(0xFFF07834),
      warningSoft: Color(0xFFFFF3EA),
      warningBorder: Color(0xFFFFD9BF),
      success: Color(0xFF48B37A),
      successSoft: Color(0xFFEAF8F1),
      successBorder: Color(0xFFCDEDDD),
      danger: Color(0xFFF26058),
      dangerSoft: Color(0xFFFFECEB),
      infoMaleGradient: [Color(0xFFFFFFFF), Color(0xFFF6FAFF)],
      infoMaleBorder: Color(0xFFE6EEF7),
      infoFemaleGradient: [Color(0xFFFFFFFF), Color(0xFFFFF7FB)],
      infoFemaleBorder: Color(0xFFF3DDE9),
      maleAvatarGradient: [Color(0xFFE9F8FA), Color(0xFFF8FCFF)],
      maleAvatarBorder: Color(0xFFDCEEF6),
      femaleAvatarGradient: [Color(0xFFFFEEF6), Color(0xFFF7F0FF)],
      femaleAvatarBorder: Color(0xFFF4D9E8),
      editButtonGradient: [Color(0xFF3FC4D3), Color(0xFF168FA3)],
    );
  }

  factory DashboardPalette.oceanTriplet(
      {Brightness brightness = Brightness.light}) {
    final isDark = brightness == Brightness.dark;
    if (isDark) {
      return const DashboardPalette(
        variant: AppThemeVariant.oceanTriplet,
        surface: Color(0xFF0F2530),
        surfaceBorder: Color(0xFF224652),
        surfaceShadow: Color(0x66030A0E),
        textPrimary: Color(0xFFF1FFFE),
        textSecondary: Color(0xFFA7C6CE),
        backgroundGradient: [
          Color(0xFF061C23),
          Color(0xFF0E2A32),
          Color(0xFF0A2433),
        ],
        primary: Color(0xFF28C8B8),
        primarySoft: Color(0xFF123D3C),
        primaryGradient: [Color(0xFF3EE0CF), Color(0xFF0EA899)],
        secondary: Color(0xFF65B7FF),
        secondarySoft: Color(0xFF153451),
        secondaryGradient: [Color(0xFF7CC6FF), Color(0xFF3189D9)],
        tertiary: Color(0xFF88D783),
        tertiarySoft: Color(0xFF183D2D),
        tertiaryGradient: [Color(0xFFA2E69D), Color(0xFF53B864)],
        headerIcon: Color(0xFF39D5C5),
        profileIcon: Color(0xFF0D2530),
        profileStatus: Color(0xFF28C8B8),
        brandAccent: Color(0xFF2BC5B6),
        resourcesGradient: [Color(0xFF123637), Color(0xFF0E3344)],
        resourcesBorder: Color(0xFF2A6766),
        resourcesTitle: Color(0xFFE9FFFB),
        resourcesSubtitle: Color(0xFF8DE4DA),
        sectionDot: Color(0xFF28C8B8),
        addButtonFill: Color(0xFF123D3C),
        addButtonBorder: Color(0xFF28C8B8),
        addButtonText: Color(0xFFE8FFFB),
        mutedSurface: Color(0xFF172F3B),
        mutedBorder: Color(0xFF2D4B58),
        mutedForeground: Color(0xFF97ADB8),
        proBadgeGradient: [Color(0xFF0EA899), Color(0xFF3189D9)],
        proBadgeText: Color(0xFFFFFFFF),
        warning: Color(0xFFFFA761),
        warningSoft: Color(0xFF452D19),
        warningBorder: Color(0xFF654628),
        success: Color(0xFF78D99D),
        successSoft: Color(0xFF173B2D),
        successBorder: Color(0xFF2C614A),
        danger: Color(0xFFFF7A73),
        dangerSoft: Color(0xFF482426),
        infoMaleGradient: [Color(0xFF102B38), Color(0xFF0D3137)],
        infoMaleBorder: Color(0xFF285461),
        infoFemaleGradient: [Color(0xFF142D3A), Color(0xFF173640)],
        infoFemaleBorder: Color(0xFF315C66),
        maleAvatarGradient: [Color(0xFF3EE0CF), Color(0xFF3189D9)],
        maleAvatarBorder: Color(0xFF8DE4DA),
        femaleAvatarGradient: [Color(0xFF7CC6FF), Color(0xFF53B864)],
        femaleAvatarBorder: Color(0xFFB8E9FF),
        editButtonGradient: [Color(0xFF3EE0CF), Color(0xFF3189D9)],
      );
    }

    return const DashboardPalette(
      variant: AppThemeVariant.oceanTriplet,
      surface: Colors.white,
      surfaceBorder: Color(0xFFDDEFEF),
      surfaceShadow: Color(0x17112C36),
      textPrimary: Color(0xFF0B2834),
      textSecondary: Color(0xFF5D7580),
      backgroundGradient: [
        Color(0xFFF2FFFC),
        Color(0xFFFAFEFF),
        Color(0xFFF1F8FF),
      ],
      primary: Color(0xFF0EA899),
      primarySoft: Color(0xFFE5FBF8),
      primaryGradient: [Color(0xFF2ED3C2), Color(0xFF0EA899)],
      secondary: Color(0xFF3189D9),
      secondarySoft: Color(0xFFEAF4FF),
      secondaryGradient: [Color(0xFF69BAFF), Color(0xFF3189D9)],
      tertiary: Color(0xFF53B864),
      tertiarySoft: Color(0xFFEAF8EE),
      tertiaryGradient: [Color(0xFF8BDD94), Color(0xFF45A85C)],
      headerIcon: Color(0xFF0EA899),
      profileIcon: Color(0xFF0B2834),
      profileStatus: Color(0xFF0EA899),
      brandAccent: Color(0xFF0EA899),
      resourcesGradient: [Color(0xFFE9FFFB), Color(0xFFEAF4FF)],
      resourcesBorder: Color(0xFFB7E5DF),
      resourcesTitle: Color(0xFF115E59),
      resourcesSubtitle: Color(0xFF2563A5),
      sectionDot: Color(0xFF0EA899),
      addButtonFill: Color(0xFFE5FBF8),
      addButtonBorder: Color(0xFF0EA899),
      addButtonText: Color(0xFF08766C),
      mutedSurface: Color(0xFFF2F6F8),
      mutedBorder: Color(0xFFD9E4E8),
      mutedForeground: Color(0xFF667A84),
      proBadgeGradient: [Color(0xFF0EA899), Color(0xFF3189D9)],
      proBadgeText: Color(0xFFFFFFFF),
      warning: Color(0xFFF07834),
      warningSoft: Color(0xFFFFF3EA),
      warningBorder: Color(0xFFFFD9BF),
      success: Color(0xFF4FB783),
      successSoft: Color(0xFFEAF8F1),
      successBorder: Color(0xFFCDEDDD),
      danger: Color(0xFFF26058),
      dangerSoft: Color(0xFFFFECEB),
      infoMaleGradient: [Color(0xFFFFFFFF), Color(0xFFF1FFFC)],
      infoMaleBorder: Color(0xFFDDEFEF),
      infoFemaleGradient: [Color(0xFFFFFFFF), Color(0xFFF1F8FF)],
      infoFemaleBorder: Color(0xFFDDEAF7),
      maleAvatarGradient: [Color(0xFFE5FBF8), Color(0xFFEAF4FF)],
      maleAvatarBorder: Color(0xFFBDE9E5),
      femaleAvatarGradient: [Color(0xFFEAF4FF), Color(0xFFEAF8EE)],
      femaleAvatarBorder: Color(0xFFCDE5F8),
      editButtonGradient: [Color(0xFF2ED3C2), Color(0xFF3189D9)],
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

    return DashboardPalette(
      variant: t < 0.5 ? variant : other.variant,
      surface: Color.lerp(surface, other.surface, t)!,
      surfaceBorder: Color.lerp(surfaceBorder, other.surfaceBorder, t)!,
      surfaceShadow: Color.lerp(surfaceShadow, other.surfaceShadow, t)!,
      textPrimary: Color.lerp(textPrimary, other.textPrimary, t)!,
      textSecondary: Color.lerp(textSecondary, other.textSecondary, t)!,
      backgroundGradient: _lerpColorList(
        backgroundGradient,
        other.backgroundGradient,
        t,
      ),
      primary: Color.lerp(primary, other.primary, t)!,
      primarySoft: Color.lerp(primarySoft, other.primarySoft, t)!,
      primaryGradient:
          _lerpColorList(primaryGradient, other.primaryGradient, t),
      secondary: Color.lerp(secondary, other.secondary, t)!,
      secondarySoft: Color.lerp(secondarySoft, other.secondarySoft, t)!,
      secondaryGradient:
          _lerpColorList(secondaryGradient, other.secondaryGradient, t),
      tertiary: Color.lerp(tertiary, other.tertiary, t)!,
      tertiarySoft: Color.lerp(tertiarySoft, other.tertiarySoft, t)!,
      tertiaryGradient:
          _lerpColorList(tertiaryGradient, other.tertiaryGradient, t),
      headerIcon: Color.lerp(headerIcon, other.headerIcon, t)!,
      profileIcon: Color.lerp(profileIcon, other.profileIcon, t)!,
      profileStatus: Color.lerp(profileStatus, other.profileStatus, t)!,
      brandAccent: Color.lerp(brandAccent, other.brandAccent, t)!,
      resourcesGradient:
          _lerpColorList(resourcesGradient, other.resourcesGradient, t),
      resourcesBorder: Color.lerp(resourcesBorder, other.resourcesBorder, t)!,
      resourcesTitle: Color.lerp(resourcesTitle, other.resourcesTitle, t)!,
      resourcesSubtitle:
          Color.lerp(resourcesSubtitle, other.resourcesSubtitle, t)!,
      sectionDot: Color.lerp(sectionDot, other.sectionDot, t)!,
      addButtonFill: Color.lerp(addButtonFill, other.addButtonFill, t)!,
      addButtonBorder: Color.lerp(addButtonBorder, other.addButtonBorder, t)!,
      addButtonText: Color.lerp(addButtonText, other.addButtonText, t)!,
      mutedSurface: Color.lerp(mutedSurface, other.mutedSurface, t)!,
      mutedBorder: Color.lerp(mutedBorder, other.mutedBorder, t)!,
      mutedForeground: Color.lerp(mutedForeground, other.mutedForeground, t)!,
      proBadgeGradient:
          _lerpColorList(proBadgeGradient, other.proBadgeGradient, t),
      proBadgeText: Color.lerp(proBadgeText, other.proBadgeText, t)!,
      warning: Color.lerp(warning, other.warning, t)!,
      warningSoft: Color.lerp(warningSoft, other.warningSoft, t)!,
      warningBorder: Color.lerp(warningBorder, other.warningBorder, t)!,
      success: Color.lerp(success, other.success, t)!,
      successSoft: Color.lerp(successSoft, other.successSoft, t)!,
      successBorder: Color.lerp(successBorder, other.successBorder, t)!,
      danger: Color.lerp(danger, other.danger, t)!,
      dangerSoft: Color.lerp(dangerSoft, other.dangerSoft, t)!,
      infoMaleGradient:
          _lerpColorList(infoMaleGradient, other.infoMaleGradient, t),
      infoMaleBorder: Color.lerp(infoMaleBorder, other.infoMaleBorder, t)!,
      infoFemaleGradient:
          _lerpColorList(infoFemaleGradient, other.infoFemaleGradient, t),
      infoFemaleBorder:
          Color.lerp(infoFemaleBorder, other.infoFemaleBorder, t)!,
      maleAvatarGradient:
          _lerpColorList(maleAvatarGradient, other.maleAvatarGradient, t),
      maleAvatarBorder:
          Color.lerp(maleAvatarBorder, other.maleAvatarBorder, t)!,
      femaleAvatarGradient:
          _lerpColorList(femaleAvatarGradient, other.femaleAvatarGradient, t),
      femaleAvatarBorder:
          Color.lerp(femaleAvatarBorder, other.femaleAvatarBorder, t)!,
      editButtonGradient:
          _lerpColorList(editButtonGradient, other.editButtonGradient, t),
    );
  }

  static List<Color> _lerpColorList(
    List<Color> left,
    List<Color> right,
    double t,
  ) {
    final length = left.length < right.length ? left.length : right.length;
    return [
      for (var index = 0; index < length; index++)
        Color.lerp(left[index], right[index], t)!,
    ];
  }
}

extension DashboardPaletteContext on BuildContext {
  DashboardPalette get dashboardPalette =>
      Theme.of(this).extension<DashboardPalette>()!;
}

class AppTheme {
  const AppTheme._();

  static ThemeData light(AppThemeVariant variant) {
    return _themeData(_paletteFor(variant, Brightness.light), Brightness.light);
  }

  static ThemeData dark(AppThemeVariant variant) {
    return _themeData(_paletteFor(variant, Brightness.dark), Brightness.dark);
  }

  static DashboardPalette _paletteFor(
    AppThemeVariant variant,
    Brightness brightness,
  ) {
    return switch (variant) {
      AppThemeVariant.softPastel =>
        DashboardPalette.softPastel(brightness: brightness),
      AppThemeVariant.oceanTriplet =>
        DashboardPalette.oceanTriplet(brightness: brightness),
    };
  }

  static ThemeData _themeData(
    DashboardPalette palette,
    Brightness brightness,
  ) {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: palette.primary,
      brightness: brightness,
      primary: palette.primary,
      secondary: palette.secondary,
      tertiary: palette.tertiary,
      surface: palette.surface,
      error: palette.danger,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: palette.backgroundGradient.first,
      appBarTheme: AppBarTheme(
        centerTitle: false,
        backgroundColor: Colors.transparent,
        foregroundColor: palette.textPrimary,
        elevation: 0,
        titleTextStyle: TextStyle(
          fontSize: 20,
          fontWeight: FontWeight.w900,
          color: palette.textPrimary,
        ),
      ),
      cardTheme: CardThemeData(
        color: palette.surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24),
          side: BorderSide(color: palette.surfaceBorder),
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: palette.mutedSurface,
        selectedColor: palette.primarySoft,
        side: BorderSide(color: palette.surfaceBorder),
        labelStyle: TextStyle(
          color: palette.textSecondary,
          fontWeight: FontWeight.w700,
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: palette.mutedSurface,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: palette.surfaceBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: palette.surfaceBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: palette.primary, width: 1.4),
        ),
      ),
      extensions: [palette],
    );
  }
}
