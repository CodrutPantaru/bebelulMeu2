import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_data.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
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

    return _GlassCard(
      padding: const EdgeInsets.fromLTRB(14, 14, 12, 14),
      child: InkWell(
        onTap: onEditTap,
        borderRadius: BorderRadius.circular(26),
        child: Row(
          children: [
            BabyAvatar(
              name: child.name,
              isFemale: isFemaleTheme,
              size: 68,
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Bună! 👋',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 19,
                      height: 1.05,
                      fontWeight: FontWeight.w900,
                      color: palette.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 7),
                  Text(
                    '${child.name} • ${child.ageLabel}',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: palette.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
            Icon(
              Icons.chevron_right_rounded,
              color: palette.textSecondary,
              size: 30,
            ),
          ],
        ),
      ),
    );
  }
}

class AngularChildInfoCard extends StatelessWidget {
  const AngularChildInfoCard({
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

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onEditTap,
        borderRadius: BorderRadius.circular(22),
        child: Ink(
          width: double.infinity,
          padding: const EdgeInsets.fromLTRB(14, 14, 12, 14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(22),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: isFemaleTheme
                  ? palette.infoFemaleGradient
                  : palette.infoMaleGradient,
            ),
            border: Border.all(
              color: isFemaleTheme
                  ? palette.infoFemaleBorder
                  : palette.infoMaleBorder,
              width: 1.4,
            ),
            boxShadow: [
              BoxShadow(
                color: palette.surfaceShadow.withValues(alpha: 0.45),
                blurRadius: 18,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            child.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 18,
                              height: 1.05,
                              fontWeight: FontWeight.w900,
                              color: palette.textPrimary,
                            ),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 9,
                            vertical: 5,
                          ),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(999),
                            color: palette.warningSoft,
                            border: Border.all(color: palette.warningBorder),
                          ),
                          child: Text(
                            child.ageLabel,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w900,
                              color: palette.textPrimary,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 9),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Icon(
                          Icons.restaurant_rounded,
                          size: 15,
                          color: palette.success,
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            'Diversificare: ${child.diversificationStatus}',
                            style: TextStyle(
                              fontSize: 12,
                              height: 1.2,
                              fontWeight: FontWeight.w800,
                              color: palette.textSecondary,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: _ChildMetricLine(
                            icon: Icons.monitor_weight_outlined,
                            label: child.weightLine,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _ChildMetricLine(
                            icon: Icons.straighten_rounded,
                            label: child.heightLine,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(colors: palette.editButtonGradient),
                ),
                child: const Icon(
                  Icons.edit_rounded,
                  color: Colors.white,
                  size: 18,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ChildMetricLine extends StatelessWidget {
  const _ChildMetricLine({
    required this.icon,
    required this.label,
  });

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Row(
      children: [
        Icon(icon, size: 15, color: palette.textSecondary),
        const SizedBox(width: 5),
        Expanded(
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w800,
              color: palette.textPrimary,
            ),
          ),
        ),
      ],
    );
  }
}

class ChildSelectorStrip extends StatelessWidget {
  const ChildSelectorStrip({
    super.key,
    required this.children,
    required this.selectedChild,
    required this.onSelectChild,
    required this.onAddChild,
    required this.onToggleSleep,
  });

  final List<DashboardChildData> children;
  final DashboardChildData selectedChild;
  final ValueChanged<String> onSelectChild;
  final VoidCallback onAddChild;
  final ValueChanged<String> onToggleSleep;

  @override
  Widget build(BuildContext context) {
    final others = children
        .where((child) => child.id != selectedChild.id)
        .toList(growable: false);

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SelectedChildAvatar(
          child: selectedChild,
          onTap: () => onSelectChild(selectedChild.id),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.only(bottom: 4),
            child: Row(
              children: [
                for (final child in others) ...[
                  _ChildAvatarWithSleep(
                    child: child,
                    onTap: () => onSelectChild(child.id),
                    onSleepTap: () => onToggleSleep(child.id),
                  ),
                  const SizedBox(width: 8),
                ],
                AddChildButton(onTap: onAddChild),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _ChildAvatarWithSleep extends StatelessWidget {
  const _ChildAvatarWithSleep({
    required this.child,
    required this.onTap,
    required this.onSleepTap,
  });

  final DashboardChildData child;
  final VoidCallback onTap;
  final VoidCallback onSleepTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final isFemale = child.sex == ChildSex.female;

    return SizedBox(
      width: 68,
      child: Column(
        children: [
          Stack(
            clipBehavior: Clip.none,
            children: [
              GestureDetector(
                onTap: onTap,
                child: BabyAvatar(
                  name: child.name,
                  isFemale: isFemale,
                  size: 50,
                ),
              ),
              Positioned(
                right: -2,
                bottom: -2,
                child: GestureDetector(
                  onTap: onSleepTap,
                  child: Container(
                    width: 24,
                    height: 24,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: child.isSleeping
                          ? palette.secondary
                          : palette.warning,
                      border: Border.all(color: palette.surface, width: 2),
                    ),
                    child: Icon(
                      child.isSleeping
                          ? Icons.bedtime_rounded
                          : Icons.wb_sunny_rounded,
                      color: Colors.white,
                      size: 12,
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            child.name,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w900,
              color: palette.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

class TodaySummaryData {
  const TodaySummaryData({
    required this.title,
    required this.value,
    required this.icon,
    required this.foreground,
    required this.background,
  });

  final String title;
  final String value;
  final IconData icon;
  final Color foreground;
  final Color background;
}

class TodaySummaryCard extends StatelessWidget {
  const TodaySummaryCard({
    super.key,
    required this.items,
  });

  final List<TodaySummaryData> items;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return _GlassCard(
      borderColor: palette.warningBorder.withValues(alpha: 0.8),
      background: palette.surface.withValues(alpha: 0.72),
      padding: const EdgeInsets.fromLTRB(10, 16, 10, 10),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.wb_sunny_outlined, size: 18, color: palette.warning),
              const SizedBox(width: 6),
              Text(
                'Astăzi',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w900,
                  color: palette.textPrimary,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              for (var index = 0; index < items.length; index++) ...[
                Expanded(child: _TodaySummaryTile(data: items[index])),
                if (index != items.length - 1) const SizedBox(width: 9),
              ],
            ],
          ),
        ],
      ),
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
    return LayoutBuilder(
      builder: (context, constraints) {
        final useSingleColumn = constraints.maxWidth < 360;
        return GridView.builder(
          itemCount: cards.length,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: useSingleColumn ? 1 : 2,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            mainAxisExtent: 78,
          ),
          itemBuilder: (context, index) => QuickActionCard(
            data: cards[index],
            onTap: cards[index].isLocked || onActionTap == null
                ? null
                : () => onActionTap!(cards[index]),
          ),
        );
      },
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
        data.isAlert ? [palette.dangerSoft, palette.surface] : data.colors;
    final borderColor = data.isAlert ? palette.danger : data.borderColor;
    final foreground = data.isAlert ? palette.danger : data.foreground;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Ink(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: gradient,
            ),
            border: Border.all(color: borderColor),
            boxShadow: [
              BoxShadow(
                color: foreground.withValues(alpha: 0.08),
                blurRadius: 18,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Row(
              children: [
                Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: palette.surface.withValues(alpha: 0.66),
                  ),
                  child: Icon(data.icon, color: foreground, size: 28),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        data.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 14,
                          height: 1.05,
                          fontWeight: FontWeight.w900,
                          color: palette.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        data.isLocked ? 'Blocat' : data.value,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: palette.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                if (data.isAlert)
                  Icon(Icons.priority_high_rounded, color: palette.danger),
              ],
            ),
          ),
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
        borderRadius: BorderRadius.circular(20),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            gradient: LinearGradient(colors: palette.resourcesGradient),
            border: Border.all(color: palette.resourcesBorder),
            boxShadow: [
              BoxShadow(
                color: palette.surfaceShadow.withValues(alpha: 0.45),
                blurRadius: 16,
                offset: const Offset(0, 7),
              ),
            ],
          ),
          child: Row(
            children: [
              Container(
                width: 54,
                height: 54,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(16),
                  color: palette.surface.withValues(alpha: 0.72),
                ),
                child: Icon(
                  Icons.article_rounded,
                  color: palette.primary,
                  size: 28,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Articole și resurse',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                        color: palette.resourcesTitle,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Ghiduri rapide pentru îngrijirea copilului.',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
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
    this.trailing,
  });

  final String title;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Row(
      children: [
        Expanded(
          child: Text(
            title,
            style: TextStyle(
              fontSize: 19,
              height: 1.1,
              fontWeight: FontWeight.w900,
              letterSpacing: -0.3,
              color: palette.textPrimary,
            ),
          ),
        ),
        if (trailing != null) trailing!,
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
    return LayoutBuilder(
      builder: (context, constraints) {
        final crossAxisCount = constraints.maxWidth >= 720 ? 7 : 4;
        return GridView.builder(
          itemCount: dashboardTools.length,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: crossAxisCount,
            mainAxisSpacing: 10,
            crossAxisSpacing: 10,
            mainAxisExtent: 82,
          ),
          itemBuilder: (context, index) => ToolCard(
            data: dashboardTools[index],
            index: index,
            onTap: onToolTap,
          ),
        );
      },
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
    final iconColor = isLocked ? palette.mutedForeground : style.foreground;
    final labelColor = isLocked ? palette.mutedForeground : palette.textPrimary;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: isLocked ? null : () => onTap?.call(data),
        child: Ink(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            color: palette.surface.withValues(alpha: 0.88),
            border: Border.all(color: palette.surfaceBorder),
            boxShadow: [
              BoxShadow(
                color: palette.surfaceShadow.withValues(alpha: 0.32),
                blurRadius: 14,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: Stack(
            children: [
              Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Container(
                      width: 32,
                      height: 32,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: style.soft,
                      ),
                      child:
                          Icon(iconForTool(data), size: 21, color: iconColor),
                    ),
                    const SizedBox(height: 7),
                    SizedBox(
                      width: double.infinity,
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(
                          data.title,
                          maxLines: 1,
                          softWrap: false,
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: labelColor,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              if (isLocked)
                Positioned(
                  top: 5,
                  right: 5,
                  child: Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(8),
                      gradient:
                          LinearGradient(colors: palette.proBadgeGradient),
                    ),
                    child: Text(
                      'PRO',
                      style: TextStyle(
                        fontSize: 8,
                        fontWeight: FontWeight.w900,
                        color: palette.proBadgeText,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }

  _ToolVisualStyle _styleForTool(DashboardPalette palette) {
    return switch (data.title) {
      'Vaccinări' => _ToolVisualStyle(
          soft: palette.warningSoft,
          foreground: palette.warning,
        ),
      'Măsurători' => _ToolVisualStyle(
          soft: palette.primarySoft,
          foreground: palette.primary,
        ),
      'Somn' => _ToolVisualStyle(
          soft: palette.secondarySoft,
          foreground: palette.secondary,
        ),
      'Temperatură' => _ToolVisualStyle(
          soft: palette.dangerSoft,
          foreground: palette.danger,
        ),
      'Tratamente' => _ToolVisualStyle(
          soft: palette.secondarySoft,
          foreground: palette.secondary,
        ),
      'Rapoarte' => _ToolVisualStyle(
          soft: palette.mutedSurface,
          foreground: palette.textSecondary,
        ),
      _ => _ToolVisualStyle(
          soft: palette.successSoft,
          foreground: palette.success,
        ),
    };
  }
}

IconData iconForTool(ToolData data) => data.icon;

class BottomNavBar extends StatelessWidget {
  const BottomNavBar({
    super.key,
    this.currentIndex = 0,
    this.onHomeTap,
    this.onJournalTap,
    this.onAddTap,
    this.onHistoryTap,
    this.onProfileTap,
  });

  final int currentIndex;
  final VoidCallback? onHomeTap;
  final VoidCallback? onJournalTap;
  final VoidCallback? onAddTap;
  final VoidCallback? onHistoryTap;
  final VoidCallback? onProfileTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      decoration: BoxDecoration(
        color: palette.surface.withValues(alpha: 0.96),
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
        border: Border(top: BorderSide(color: palette.surfaceBorder)),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.72),
            blurRadius: 24,
            offset: const Offset(0, -8),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 520),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(18, 8, 18, 7),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  BottomNavItem(
                    title: 'Acasă',
                    icon: Icons.home_rounded,
                    selected: currentIndex == 0,
                    onTap: onHomeTap,
                  ),
                  BottomNavItem(
                    title: 'Jurnal',
                    icon: Icons.calendar_month_outlined,
                    selected: currentIndex == 1,
                    onTap: onJournalTap,
                  ),
                  _CenterAddButton(onTap: onAddTap),
                  BottomNavItem(
                    title: 'Istoric',
                    icon: Icons.schedule_rounded,
                    selected: currentIndex == 3,
                    onTap: onHistoryTap,
                  ),
                  BottomNavItem(
                    title: 'Profil',
                    icon: Icons.person_outline_rounded,
                    selected: currentIndex == 4,
                    onTap: onProfileTap,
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
    required this.selected,
    this.onTap,
  });

  final String title;
  final IconData icon;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final color = selected ? palette.primary : palette.textSecondary;

    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: onTap,
      child: SizedBox(
        width: 58,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 5),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 24, color: color),
              const SizedBox(height: 4),
              Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  color: color,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class LandingFooterBar extends StatelessWidget {
  const LandingFooterBar({
    super.key,
    required this.onMedicinesTap,
    required this.onDiapersTap,
    required this.onFormulaTap,
    required this.onHistoryTap,
    this.medsAlert = false,
    this.diapersAlert = false,
    this.formulaAlert = false,
  });

  final VoidCallback onMedicinesTap;
  final VoidCallback onDiapersTap;
  final VoidCallback onFormulaTap;
  final VoidCallback onHistoryTap;
  final bool medsAlert;
  final bool diapersAlert;
  final bool formulaAlert;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      decoration: BoxDecoration(
        color: palette.surface.withValues(alpha: 0.97),
        border: Border(top: BorderSide(color: palette.surfaceBorder)),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.62),
            blurRadius: 22,
            offset: const Offset(0, -7),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 720),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  _FooterAction(
                    title: 'Medicamente',
                    icon: Icons.medication_liquid_rounded,
                    color: palette.secondary,
                    softColor: palette.secondarySoft,
                    alert: medsAlert,
                    onTap: onMedicinesTap,
                  ),
                  _FooterAction(
                    title: 'Scutece',
                    icon: Icons.baby_changing_station_rounded,
                    color: palette.success,
                    softColor: palette.successSoft,
                    alert: diapersAlert,
                    onTap: onDiapersTap,
                  ),
                  _FooterAction(
                    title: 'Formula',
                    icon: Icons.local_drink_rounded,
                    color: palette.warning,
                    softColor: palette.warningSoft,
                    alert: formulaAlert,
                    onTap: onFormulaTap,
                  ),
                  _FooterAction(
                    title: 'Istoric',
                    icon: Icons.schedule_rounded,
                    color: palette.primary,
                    softColor: palette.primarySoft,
                    onTap: onHistoryTap,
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

class _FooterAction extends StatelessWidget {
  const _FooterAction({
    required this.title,
    required this.icon,
    required this.color,
    required this.softColor,
    required this.onTap,
    this.alert = false,
  });

  final String title;
  final IconData icon;
  final Color color;
  final Color softColor;
  final VoidCallback onTap;
  final bool alert;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          InkWell(
            borderRadius: BorderRadius.circular(18),
            onTap: onTap,
            child: Ink(
              width: 92,
              padding: const EdgeInsets.symmetric(vertical: 9),
              decoration: BoxDecoration(
                color: softColor.withValues(alpha: 0.58),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: color.withValues(alpha: 0.18)),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(icon, color: color, size: 25),
                  const SizedBox(height: 4),
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 10,
                      letterSpacing: 0.2,
                      fontWeight: FontWeight.w900,
                      color: palette.textPrimary,
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (alert)
            Positioned(
              top: -2,
              right: 5,
              child: Container(
                width: 15,
                height: 15,
                decoration: BoxDecoration(
                  color: palette.danger,
                  shape: BoxShape.circle,
                  border: Border.all(color: palette.surface, width: 2),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _TodaySummaryTile extends StatelessWidget {
  const _TodaySummaryTile({
    required this.data,
  });

  final TodaySummaryData data;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      constraints: const BoxConstraints(minHeight: 108),
      padding: const EdgeInsets.fromLTRB(8, 14, 8, 12),
      decoration: BoxDecoration(
        color: palette.surface.withValues(alpha: 0.86),
        borderRadius: BorderRadius.circular(17),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Column(
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: data.background,
            ),
            child: Icon(data.icon, color: data.foreground, size: 22),
          ),
          const SizedBox(height: 10),
          Text(
            data.title,
            maxLines: 2,
            textAlign: TextAlign.center,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 11.5,
              height: 1.18,
              fontWeight: FontWeight.w700,
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            data.value,
            maxLines: 1,
            textAlign: TextAlign.center,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
        ],
      ),
    );
  }
}

class _CenterAddButton extends StatelessWidget {
  const _CenterAddButton({
    this.onTap,
  });

  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Transform.translate(
      offset: const Offset(0, -13),
      child: InkWell(
        onTap: onTap,
        customBorder: const CircleBorder(),
        child: Container(
          width: 58,
          height: 58,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: palette.primaryGradient,
            ),
            boxShadow: [
              BoxShadow(
                color: palette.primary.withValues(alpha: 0.36),
                blurRadius: 18,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: const Icon(Icons.add_rounded, color: Colors.white, size: 34),
        ),
      ),
    );
  }
}

class _GlassCard extends StatelessWidget {
  const _GlassCard({
    required this.child,
    required this.padding,
    this.borderColor,
    this.background,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color? borderColor;
  final Color? background;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      width: double.infinity,
      padding: padding,
      decoration: BoxDecoration(
        color: background ?? palette.surface.withValues(alpha: 0.9),
        borderRadius: BorderRadius.circular(26),
        border: Border.all(color: borderColor ?? palette.surfaceBorder),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.45),
            blurRadius: 24,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: child,
    );
  }
}

class _ToolVisualStyle {
  const _ToolVisualStyle({
    required this.soft,
    required this.foreground,
  });

  final Color soft;
  final Color foreground;
}
