import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_data.dart';
import 'package:flutter/material.dart';

class DashboardHeader extends StatelessWidget {
  const DashboardHeader({
    super.key,
    required this.themeVariant,
    required this.onThemeToggle,
    required this.onProfileTap,
  });

  final AppThemeVariant themeVariant;
  final VoidCallback onThemeToggle;
  final VoidCallback onProfileTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      height: 82,
      decoration: BoxDecoration(
        color: palette.surface,
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow,
            blurRadius: 24,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1120),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Row(
              children: [
                Expanded(
                  child: Row(
                    children: [
                      Container(
                        width: 56,
                        height: 56,
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: palette.surface,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: palette.surfaceBorder),
                          boxShadow: [
                            BoxShadow(
                              color:
                                  palette.surfaceShadow.withValues(alpha: 0.7),
                              blurRadius: 16,
                              offset: const Offset(0, 8),
                            ),
                          ],
                        ),
                        child: Container(
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            gradient: LinearGradient(
                              colors: [
                                palette.primarySoft,
                                palette.tertiarySoft
                              ],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                            border: Border.all(color: palette.surfaceBorder),
                          ),
                          child: Icon(
                            Icons.child_care_rounded,
                            color: palette.headerIcon,
                            size: 20,
                          ),
                        ),
                      ),
                      const SizedBox(width: 14),
                      RichText(
                        text: TextSpan(
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w900,
                            color: palette.textPrimary,
                          ),
                          children: [
                            const TextSpan(text: 'Bebelul '),
                            TextSpan(
                              text: 'Meu',
                              style: TextStyle(color: palette.brandAccent),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                _ThemeSwitcher(
                  label: themeVariant.label,
                  onTap: onThemeToggle,
                ),
                const SizedBox(width: 12),
                InkWell(
                  onTap: onProfileTap,
                  borderRadius: BorderRadius.circular(999),
                  child: Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      gradient: LinearGradient(
                        colors: [palette.tertiarySoft, palette.primarySoft],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                    ),
                    child: Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Center(
                          child: Icon(
                            Icons.person_rounded,
                            size: 18,
                            color: palette.profileIcon,
                          ),
                        ),
                        Positioned(
                          right: -1,
                          bottom: -1,
                          child: _StatusDot(color: palette.profileStatus),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class DashboardBackground extends StatelessWidget {
  const DashboardBackground({
    super.key,
    required this.isFemaleTheme,
    required this.child,
  });

  final bool isFemaleTheme;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final leftGlow =
        isFemaleTheme ? palette.secondarySoft : palette.primarySoft;
    final rightGlow = palette.tertiarySoft;

    return Stack(
      fit: StackFit.expand,
      children: [
        DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: palette.backgroundGradient,
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
            ),
          ),
        ),
        Positioned(
          top: 60,
          left: -140,
          child: Container(
            width: 360,
            height: 360,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: leftGlow.withValues(alpha: 0.65),
            ),
          ),
        ),
        Positioned(
          right: -120,
          bottom: 140,
          child: Container(
            width: 320,
            height: 320,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: rightGlow.withValues(alpha: 0.55),
            ),
          ),
        ),
        child,
      ],
    );
  }
}

class SelectedChildAvatar extends StatelessWidget {
  const SelectedChildAvatar({
    super.key,
    required this.child,
    required this.onTap,
  });

  final DashboardChildData child;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final isFemale = child.sex == ChildSex.female;
    final colors =
        isFemale ? palette.femaleAvatarGradient : palette.maleAvatarGradient;
    final border =
        isFemale ? palette.femaleAvatarBorder : palette.maleAvatarBorder;

    return GestureDetector(
      onTap: onTap,
      child: SizedBox(
        width: 118,
        child: Column(
          children: [
            Stack(
              clipBehavior: Clip.none,
              children: [
                Container(
                  width: 98,
                  height: 98,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: LinearGradient(colors: colors),
                    border: Border.all(color: border, width: 4),
                    boxShadow: [
                      BoxShadow(
                        color: palette.surfaceShadow.withValues(alpha: 0.95),
                        blurRadius: 20,
                        offset: const Offset(0, 10),
                      ),
                    ],
                  ),
                  child: Center(
                    child: Text(
                      child.name.characters.first.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 30,
                        fontWeight: FontWeight.w900,
                        color: Colors.white,
                      ),
                    ),
                  ),
                ),
                Positioned(
                  right: -2,
                  bottom: -2,
                  child: Container(
                    width: 32,
                    height: 32,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: child.isSleeping
                          ? palette.secondary
                          : palette.warning,
                      border: Border.all(color: Colors.white, width: 2),
                    ),
                    child: Icon(
                      child.isSleeping
                          ? Icons.bedtime_rounded
                          : Icons.wb_sunny_rounded,
                      size: 16,
                      color: Colors.white,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              child.name,
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w900,
                color: palette.textPrimary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class SmallChildAvatar extends StatelessWidget {
  const SmallChildAvatar({
    super.key,
    required this.child,
    required this.onTap,
  });

  final DashboardChildData child;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final isFemale = child.sex == ChildSex.female;
    final bg = isFemale ? palette.secondarySoft : palette.primarySoft;
    final fg = isFemale ? palette.secondary : palette.primary;

    return GestureDetector(
      onTap: onTap,
      child: SizedBox(
        width: 72,
        child: Column(
          children: [
            Stack(
              clipBehavior: Clip.none,
              children: [
                Container(
                  width: 54,
                  height: 54,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: bg,
                    boxShadow: [
                      BoxShadow(
                        color: palette.surfaceShadow.withValues(alpha: 0.4),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Center(
                    child: Text(
                      child.name.characters.first.toUpperCase(),
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w900,
                        color: fg,
                      ),
                    ),
                  ),
                ),
                Positioned(
                  right: -1,
                  bottom: -1,
                  child: Container(
                    width: 24,
                    height: 24,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: child.isSleeping
                          ? palette.secondary
                          : palette.warning,
                      border: Border.all(color: Colors.white, width: 1.6),
                    ),
                    child: Icon(
                      child.isSleeping
                          ? Icons.bedtime_rounded
                          : Icons.wb_sunny_rounded,
                      size: 12,
                      color: Colors.white,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              child.name,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w900,
                color: palette.textSecondary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class AddChildButton extends StatelessWidget {
  const AddChildButton({
    super.key,
    required this.onTap,
  });

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: SizedBox(
        width: 84,
        child: Column(
          children: [
            Container(
              width: 54,
              height: 54,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: palette.addButtonFill,
                border: Border.all(color: palette.addButtonBorder, width: 2),
                boxShadow: [
                  BoxShadow(
                    color: palette.addButtonBorder.withValues(alpha: 0.15),
                    blurRadius: 18,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: Icon(
                Icons.add_rounded,
                color: palette.addButtonText,
                size: 24,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'Adauga',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w900,
                color: palette.addButtonText,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ThemeSwitcher extends StatelessWidget {
  const _ThemeSwitcher({
    required this.label,
    required this.onTap,
  });

  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return IconButton(
      onPressed: onTap,
      style: IconButton.styleFrom(
        backgroundColor: palette.tertiarySoft,
        side: BorderSide(color: palette.surfaceBorder),
      ),
      icon: Icon(Icons.palette_outlined, size: 18, color: palette.tertiary),
      tooltip: label,
    );
  }
}

class _StatusDot extends StatelessWidget {
  const _StatusDot({
    required this.color,
  });

  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 12,
      height: 12,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: color,
        border: Border.all(color: Colors.white, width: 2),
      ),
    );
  }
}
