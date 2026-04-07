import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_data.dart';
import 'package:flutter/material.dart';

class ChildInfoCard extends StatelessWidget {
  const ChildInfoCard({
    super.key,
    required this.child,
    required this.isFemaleTheme,
    this.onEditTap,
  });

  final DashboardChildData child;
  final bool isFemaleTheme;
  final VoidCallback? onEditTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final colors =
        isFemaleTheme ? palette.infoFemaleGradient : palette.infoMaleGradient;
    final border =
        isFemaleTheme ? palette.infoFemaleBorder : palette.infoMaleBorder;

    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(22),
        gradient: LinearGradient(colors: colors),
        border: Border.all(color: border, width: 1.6),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.9),
            blurRadius: 20,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Flexible(
                        child: Text(
                          child.name,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w900,
                            color: palette.textPrimary,
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(999),
                          color: palette.warningSoft,
                          border: Border.all(color: palette.warningBorder),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.cake_outlined,
                              size: 14,
                              color: palette.warning,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              child.ageLabel,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                                color: palette.warning,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  DiversificationLine(value: child.diversificationStatus),
                  const SizedBox(height: 8),
                  _MeasurementLine(
                    icon: Icons.monitor_weight_rounded,
                    value: child.weightLine,
                  ),
                  const SizedBox(height: 6),
                  _MeasurementLine(
                    icon: Icons.height_rounded,
                    value: child.heightLine,
                  ),
                ],
              ),
            ),
            const SizedBox(width: 12),
            InkWell(
              onTap: onEditTap,
              borderRadius: BorderRadius.circular(999),
              child: Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(colors: palette.editButtonGradient),
                  boxShadow: [
                    BoxShadow(
                      color: palette.primary.withValues(alpha: 0.25),
                      blurRadius: 12,
                      offset: const Offset(0, 5),
                    ),
                  ],
                ),
                child: const Icon(
                  Icons.edit_rounded,
                  size: 18,
                  color: Colors.white,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class DiversificationLine extends StatelessWidget {
  const DiversificationLine({
    super.key,
    required this.value,
  });

  final String value;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(
          Icons.apple_rounded,
          size: 16,
          color: palette.danger,
        ),
        const SizedBox(width: 8),
        RichText(
          text: TextSpan(
            style: TextStyle(
              fontSize: 13,
              height: 1.35,
              color: palette.textSecondary,
            ),
            children: [
              const TextSpan(
                text: 'Diversificare: ',
                style: TextStyle(fontWeight: FontWeight.w800),
              ),
              TextSpan(
                text: value,
                style: TextStyle(
                  fontWeight: FontWeight.w600,
                  color: palette.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class StatusLine extends StatelessWidget {
  const StatusLine({
    super.key,
    required this.value,
  });

  final String value;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Row(
      children: [
        Icon(
          Icons.schedule_rounded,
          size: 15,
          color: palette.textSecondary,
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            value,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: palette.textSecondary,
            ),
          ),
        ),
      ],
    );
  }
}

class _MeasurementLine extends StatelessWidget {
  const _MeasurementLine({
    required this.icon,
    required this.value,
  });

  final IconData icon;
  final String value;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Row(
      children: [
        Icon(icon, size: 14, color: palette.textSecondary),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            value,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: palette.textSecondary,
            ),
          ),
        ),
      ],
    );
  }
}

class QuickActionsSection extends StatelessWidget {
  const QuickActionsSection({
    super.key,
    required this.cards,
    this.onActionTap,
  });

  final List<QuickActionData> cards;
  final ValueChanged<QuickActionData>? onActionTap;

  @override
  Widget build(BuildContext context) {
    return GridView.builder(
      itemCount: cards.length,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        mainAxisSpacing: 12,
        crossAxisSpacing: 12,
        mainAxisExtent: 72,
      ),
      itemBuilder: (context, index) => QuickActionCard(
        data: cards[index],
        onTap: cards[index].isLocked || onActionTap == null
            ? null
            : () => onActionTap!(cards[index]),
      ),
    );
  }
}

class QuickActionCard extends StatelessWidget {
  const QuickActionCard({
    super.key,
    required this.data,
    this.onTap,
  });

  final QuickActionData data;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final gradient =
        data.isAlert ? [palette.dangerSoft, Colors.white] : data.colors;
    final borderColor = data.isAlert ? palette.danger : data.borderColor;
    final foreground = data.isAlert ? palette.danger : data.foreground;
    final shadowColor = data.isAlert
        ? palette.danger.withValues(alpha: 0.16)
        : palette.surfaceShadow.withValues(alpha: 0.45);

    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: onTap,
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            Ink(
              height: 68,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(18),
                gradient: LinearGradient(colors: gradient),
                border: Border.all(color: borderColor),
                boxShadow: [
                  BoxShadow(
                    color: shadowColor,
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(data.icon, size: 18, color: foreground),
                  const SizedBox(height: 6),
                  Text(
                    data.title.toUpperCase(),
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.6,
                      color: foreground,
                    ),
                  ),
                  const SizedBox(height: 2),
                  if (data.isLocked)
                    Icon(
                      Icons.lock_rounded,
                      size: 10,
                      color: palette.mutedForeground,
                    )
                  else if (data.value.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                      child: Text(
                        data.value,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: foreground.withValues(alpha: 0.82),
                        ),
                      ),
                    )
                  else
                    Text(
                      '.',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w900,
                        color: palette.sectionDot,
                      ),
                    ),
                ],
              ),
            ),
            if (data.isAlert)
              Positioned(
                top: -6,
                right: 8,
                child: Container(
                  width: 22,
                  height: 22,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: palette.danger,
                    boxShadow: [
                      BoxShadow(
                        color: palette.danger.withValues(alpha: 0.24),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: const Icon(
                    Icons.priority_high_rounded,
                    size: 14,
                    color: Colors.white,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class ResourcesCard extends StatelessWidget {
  const ResourcesCard({
    super.key,
    this.onTap,
  });

  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            gradient: LinearGradient(colors: palette.resourcesGradient),
            border: Border.all(color: palette.resourcesBorder),
            boxShadow: [
              BoxShadow(
                color: palette.surfaceShadow.withValues(alpha: 0.6),
                blurRadius: 10,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Row(
            children: [
              _LeadingGradientBox(
                colors: [palette.secondary, palette.tertiary],
                icon: Icons.phone_in_talk_rounded,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Numere utile',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w900,
                        color: palette.resourcesTitle,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Urgente, pediatrie si suport rapid',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: palette.resourcesSubtitle,
                      ),
                    ),
                  ],
                ),
              ),
              Icon(
                Icons.chevron_right_rounded,
                color: palette.resourcesSubtitle,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class SectionHeading extends StatelessWidget {
  const SectionHeading({
    super.key,
    required this.title,
  });

  final String title;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Row(
      children: [
        Container(
          width: 12,
          height: 12,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: palette.sectionDot,
            boxShadow: [
              BoxShadow(
                color: palette.sectionDot.withValues(alpha: 0.28),
                spreadRadius: 5,
                blurRadius: 0,
              ),
            ],
          ),
        ),
        const SizedBox(width: 12),
        Text(
          title,
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w900,
            color: palette.textPrimary,
          ),
        ),
      ],
    );
  }
}

class ToolGrid extends StatelessWidget {
  const ToolGrid({
    super.key,
    this.onToolTap,
  });

  final ValueChanged<ToolData>? onToolTap;

  @override
  Widget build(BuildContext context) {
    return GridView.builder(
      itemCount: dashboardTools.length,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 3,
        mainAxisSpacing: 12,
        crossAxisSpacing: 12,
        mainAxisExtent: 92,
      ),
      itemBuilder: (context, index) => ToolCard(
        data: dashboardTools[index],
        index: index,
        onTap: onToolTap,
      ),
    );
  }
}

class ToolCard extends StatelessWidget {
  const ToolCard({
    super.key,
    required this.data,
    required this.index,
    this.onTap,
  });

  final ToolData data;
  final int index;
  final ValueChanged<ToolData>? onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final style = _styleForTool(palette);
    final isLocked = data.isPro;
    final cardGradient = isLocked
        ? [palette.mutedSurface, palette.mutedSurface.withValues(alpha: 0.92)]
        : [
            style.gradient.first.withValues(alpha: 0.92),
            style.gradient.last.withValues(alpha: 0.72),
          ];
    final borderColor =
        isLocked ? palette.mutedBorder : style.border.withValues(alpha: 0.85);
    final iconColor = isLocked ? palette.mutedForeground : style.foreground;
    final labelColor = isLocked
        ? palette.mutedForeground.withValues(alpha: 0.92)
        : style.foreground;
    final shadowColor = isLocked
        ? palette.surfaceShadow.withValues(alpha: 0.12)
        : style.foreground.withValues(alpha: 0.12);

    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: isLocked ? null : () => onTap?.call(data),
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            Ink(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(20),
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: cardGradient,
                ),
                border: Border.all(color: borderColor),
                boxShadow: [
                  BoxShadow(
                    color: shadowColor,
                    blurRadius: 16,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: Container(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color:
                        Colors.white.withValues(alpha: isLocked ? 0.16 : 0.42),
                  ),
                ),
                child: Padding(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(iconForTool(data), size: 24, color: iconColor),
                      const SizedBox(height: 8),
                      SizedBox(
                        width: double.infinity,
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Text(
                            data.title.toUpperCase(),
                            maxLines: 1,
                            softWrap: false,
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.5,
                              color: labelColor,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            if (isLocked)
              Positioned(
                top: 4,
                right: 4,
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(7),
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: palette.proBadgeGradient,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: palette.proBadgeGradient.last
                            .withValues(alpha: 0.24),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Text(
                    'PRO',
                    style: TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.9,
                      color: palette.proBadgeText,
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  _ToolVisualStyle _styleForTool(DashboardPalette palette) {
    if (data.isPro) {
      return _ToolVisualStyle(
        gradient: [palette.mutedSurface, Colors.white],
        border: palette.mutedBorder,
        foreground: palette.mutedForeground,
      );
    }

    return switch (data.title) {
      'Vaccinari' => _ToolVisualStyle(
          gradient: [palette.tertiarySoft, Colors.white],
          border: palette.tertiarySoft,
          foreground: palette.tertiary,
        ),
      'Masuratori' => _ToolVisualStyle(
          gradient: [palette.secondarySoft, Colors.white],
          border: palette.secondarySoft,
          foreground: palette.secondary,
        ),
      'Temperatura' => _ToolVisualStyle(
          gradient: [palette.dangerSoft, Colors.white],
          border: palette.dangerSoft,
          foreground: palette.danger,
        ),
      'Somn' => _ToolVisualStyle(
          gradient: [palette.warningSoft, Colors.white],
          border: palette.warningBorder,
          foreground: palette.warning,
        ),
      _ => _ToolVisualStyle(
          gradient: [palette.successSoft, Colors.white],
          border: palette.successBorder,
          foreground: palette.success,
        ),
    };
  }
}

IconData iconForTool(ToolData data) => data.icon;

class BottomNavBar extends StatelessWidget {
  const BottomNavBar({
    super.key,
    this.onMedicationTap,
    this.onDiapersTap,
    this.onFormulaTap,
  });

  final VoidCallback? onMedicationTap;
  final VoidCallback? onDiapersTap;
  final VoidCallback? onFormulaTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      decoration: BoxDecoration(
        color: palette.surface,
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow,
            blurRadius: 18,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 760),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 10, 24, 8),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  BottomNavItem(
                    title: 'MEDICAMENTE',
                    icon: Icons.medication_liquid_rounded,
                    foreground: palette.secondary,
                    badgeColor: palette.sectionDot,
                    onTap: onMedicationTap,
                  ),
                  BottomNavItem(
                    title: 'SCUTECE',
                    icon: Icons.inventory_2_rounded,
                    foreground: palette.primary,
                    badgeColor: palette.success,
                    onTap: onDiapersTap,
                  ),
                  BottomNavItem(
                    title: 'LAPTE PRAF',
                    icon: Icons.local_drink_rounded,
                    foreground: palette.tertiary,
                    badgeColor: palette.warning,
                    onTap: onFormulaTap,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class BottomNavItem extends StatelessWidget {
  const BottomNavItem({
    super.key,
    required this.title,
    required this.icon,
    required this.foreground,
    required this.badgeColor,
    this.onTap,
  });

  final String title;
  final IconData icon;
  final Color foreground;
  final Color badgeColor;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Stack(
              clipBehavior: Clip.none,
              children: [
                Icon(icon, size: 28, color: foreground),
                Positioned(
                  top: -1,
                  right: -4,
                  child: Container(
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: badgeColor,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              title,
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.8,
                color: foreground,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LeadingGradientBox extends StatelessWidget {
  const _LeadingGradientBox({
    required this.colors,
    required this.icon,
  });

  final List<Color> colors;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 38,
      height: 38,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        gradient: LinearGradient(colors: colors),
      ),
      child: Icon(icon, color: Colors.white, size: 20),
    );
  }
}

class _ToolVisualStyle {
  const _ToolVisualStyle({
    required this.gradient,
    required this.border,
    required this.foreground,
  });

  final List<Color> gradient;
  final Color border;
  final Color foreground;
}
