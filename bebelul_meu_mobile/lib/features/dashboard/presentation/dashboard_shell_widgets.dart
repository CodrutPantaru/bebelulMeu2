import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_data.dart';
import 'package:flutter/material.dart';

class DashboardHeader extends StatelessWidget {
  const DashboardHeader({
    super.key,
    required this.onProfileTap,
    this.profileInitial = 'D',
    this.onBack,
  });

  final VoidCallback onProfileTap;
  final String profileInitial;
  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      decoration: BoxDecoration(
        color: palette.surface.withValues(alpha: 0.94),
        border: Border(
          bottom: BorderSide(color: palette.surfaceBorder),
        ),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.32),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 760),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(18, 10, 18, 10),
            child: Row(
              children: [
                if (onBack != null) ...[
                  _RoundIconButton(
                    icon: Icons.arrow_back_rounded,
                    onTap: onBack!,
                  ),
                  const SizedBox(width: 10),
                ],
                const AppBrandMark(size: 50),
                const SizedBox(width: 14),
                Expanded(
                  child: RichText(
                    text: TextSpan(
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.3,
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
                ),
                ProfileMenuButton(
                  initial: profileInitial,
                  onTap: onProfileTap,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class FeaturePageScaffold extends StatelessWidget {
  const FeaturePageScaffold({
    super.key,
    required this.title,
    required this.subtitle,
    required this.child,
    this.isFemaleTheme = false,
    this.onBack,
    this.onProfileTap,
    this.floatingActionButton,
    this.showFooter = false,
    this.footerBackLabel = 'Inapoi',
    this.footerActionLabel,
    this.footerActionIcon = Icons.add_rounded,
    this.onFooterAction,
    this.footerActionDisabled = false,
    this.footerActionLoading = false,
    this.contentPadding = const EdgeInsets.fromLTRB(20, 18, 20, 28),
    this.maxWidth = 620,
  });

  final String title;
  final String subtitle;
  final Widget child;
  final bool isFemaleTheme;
  final VoidCallback? onBack;
  final VoidCallback? onProfileTap;
  final Widget? floatingActionButton;
  final bool showFooter;
  final String footerBackLabel;
  final String? footerActionLabel;
  final IconData footerActionIcon;
  final VoidCallback? onFooterAction;
  final bool footerActionDisabled;
  final bool footerActionLoading;
  final EdgeInsetsGeometry contentPadding;
  final double maxWidth;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.transparent,
      floatingActionButton: floatingActionButton,
      bottomNavigationBar: showFooter || onFooterAction != null
          ? PageActionFooter(
              backLabel: footerBackLabel,
              actionLabel: footerActionLabel,
              actionIcon: footerActionIcon,
              actionDisabled: footerActionDisabled,
              actionLoading: footerActionLoading,
              onBack: onBack ?? () => Navigator.of(context).maybePop(),
              onAction: onFooterAction,
            )
          : null,
      body: DashboardBackground(
        isFemaleTheme: isFemaleTheme,
        child: SafeArea(
          bottom: false,
          child: Column(
            children: [
              DashboardHeader(
                onBack: onBack ?? () => Navigator.of(context).maybePop(),
                onProfileTap: onProfileTap ?? () => showAppProfileMenu(context),
              ),
              Expanded(
                child: SingleChildScrollView(
                  padding: contentPadding,
                  child: Center(
                    child: ConstrainedBox(
                      constraints: BoxConstraints(maxWidth: maxWidth),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          FeatureTitleBlock(
                            title: title,
                            subtitle: subtitle,
                          ),
                          const SizedBox(height: 18),
                          child,
                        ],
                      ),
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
}

class FeatureHeader extends StatelessWidget {
  const FeatureHeader({
    super.key,
    required this.title,
    required this.subtitle,
    this.onBack,
    this.onProfileTap,
  });

  final String title;
  final String subtitle;
  final VoidCallback? onBack;
  final VoidCallback? onProfileTap;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        DashboardHeader(
          onBack: onBack ?? () => Navigator.of(context).maybePop(),
          onProfileTap: onProfileTap ?? () => showAppProfileMenu(context),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 8),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 980),
              child: FeatureTitleBlock(
                title: title,
                subtitle: subtitle,
              ),
            ),
          ),
        ),
      ],
    );
  }
}

Future<void> showAppProfileMenu(BuildContext context) {
  final controller = AppScope.of(context);
  final rootContext = context;
  var themeMode = controller.preferences.themeMode;
  var languageCode = controller.preferences.languageCode;

  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useRootNavigator: true,
    backgroundColor: Colors.transparent,
    builder: (sheetContext) {
      return StatefulBuilder(
        builder: (context, setSheetState) {
          final palette = context.dashboardPalette;
          final session = controller.authSession;
          final email = session?.email ?? 'Vizitator';
          final statusLabel = _profileStatusLabel(controller.hasProAccess,
              session?.isGuest ?? false, session?.planStatus);

          void navigateTo(String routeName) {
            Navigator.of(sheetContext, rootNavigator: true).pop();
            Future<void>.delayed(const Duration(milliseconds: 260), () {
              if (rootContext.mounted) {
                Navigator.of(rootContext, rootNavigator: true)
                    .pushNamed(routeName);
              }
            });
          }

          Future<void> requestNotifications() async {
            final granted = await controller.requestNotificationPermission();
            if (!rootContext.mounted) {
              return;
            }
            ScaffoldMessenger.of(rootContext).showSnackBar(
              SnackBar(
                content: Text(
                  granted
                      ? 'Notificarile au fost activate.'
                      : 'Permisiunea pentru notificari nu este activa.',
                ),
                behavior: SnackBarBehavior.floating,
              ),
            );
          }

          return SafeArea(
            top: false,
            child: Padding(
              padding: EdgeInsets.only(
                left: 12,
                right: 12,
                bottom: MediaQuery.of(context).viewInsets.bottom + 12,
              ),
              child: Material(
                color: palette.surface,
                borderRadius: BorderRadius.circular(30),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 560),
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 18),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Container(
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(24),
                            gradient:
                                LinearGradient(colors: palette.primaryGradient),
                            boxShadow: [
                              BoxShadow(
                                color: palette.primary.withValues(alpha: 0.24),
                                blurRadius: 18,
                                offset: const Offset(0, 9),
                              ),
                            ],
                          ),
                          child: Row(
                            children: [
                              Stack(
                                clipBehavior: Clip.none,
                                alignment: Alignment.center,
                                children: [
                                  CircleAvatar(
                                    radius: 27,
                                    backgroundColor: Colors.white24,
                                    child: Text(
                                      email.characters.first.toUpperCase(),
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontSize: 20,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                  ),
                                  if (controller.hasProAccess)
                                    const Positioned(
                                      top: -18,
                                      child: Text(
                                        'ðŸ‘‘',
                                        style: TextStyle(fontSize: 18),
                                      ),
                                    ),
                                ],
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      email,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontSize: 17,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                    const SizedBox(height: 7),
                                    _ProfileStatusPill(label: statusLabel),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                        if (!controller.hasProAccess) ...[
                          const SizedBox(height: 12),
                          FilledButton.icon(
                            onPressed: () => navigateTo('/upgrade'),
                            icon: const Icon(Icons.workspace_premium_rounded),
                            label: const Text('Upgrade la PRO'),
                            style: FilledButton.styleFrom(
                              backgroundColor: palette.warning,
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(vertical: 13),
                            ),
                          ),
                        ],
                        const SizedBox(height: 12),
                        _ProfileMenuTile(
                          icon: Icons.person_rounded,
                          title: 'Setari cont',
                          subtitle: 'Profil, legal, suport si resurse',
                          onTap: () => navigateTo('/settings'),
                        ),
                        _ProfileMenuTile(
                          icon: Icons.tune_rounded,
                          title: 'Configurare aplicatie',
                          subtitle: 'Tema, unitati si notificari',
                          onTap: () => navigateTo('/config'),
                        ),
                        _ProfileMenuTile(
                          icon: Icons.child_care_rounded,
                          title: 'Profiluri copii',
                          subtitle:
                              'Adauga, editeaza, selecteaza copilul activ',
                          onTap: () => navigateTo('/children'),
                        ),
                        const _ProfileMenuDivider(),
                        Text(
                          'Tema',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w900,
                            color: palette.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 8),
                        SegmentedButton<String>(
                          showSelectedIcon: false,
                          selected: {themeMode},
                          segments: const [
                            ButtonSegment(
                              value: 'system',
                              label: Text('Sistem'),
                              icon: Icon(Icons.brightness_auto_rounded),
                            ),
                            ButtonSegment(
                              value: 'light',
                              label: Text('Light'),
                              icon: Icon(Icons.light_mode_rounded),
                            ),
                            ButtonSegment(
                              value: 'dark',
                              label: Text('Dark'),
                              icon: Icon(Icons.dark_mode_rounded),
                            ),
                          ],
                          onSelectionChanged: (selection) {
                            if (selection.isEmpty) {
                              return;
                            }
                            final value = selection.first;
                            setSheetState(() => themeMode = value);
                            controller.updatePreferences(
                              controller.preferences.copyWith(
                                themeMode: value,
                              ),
                            );
                          },
                        ),
                        const SizedBox(height: 14),
                        Text(
                          'Limba',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w900,
                            color: palette.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(16),
                            color: palette.mutedSurface,
                            border: Border.all(color: palette.surfaceBorder),
                          ),
                          child: DropdownButtonHideUnderline(
                            child: DropdownButton<String>(
                              value: languageCode,
                              isExpanded: true,
                              items: const [
                                DropdownMenuItem(
                                  value: 'ro',
                                  child: Text('Romana'),
                                ),
                                DropdownMenuItem(
                                  value: 'en',
                                  child: Text('English'),
                                ),
                                DropdownMenuItem(
                                  value: 'it',
                                  child: Text('Italiano'),
                                ),
                                DropdownMenuItem(
                                  value: 'fr',
                                  child: Text('Francais'),
                                ),
                                DropdownMenuItem(
                                  value: 'es',
                                  child: Text('Espanol'),
                                ),
                                DropdownMenuItem(
                                  value: 'de',
                                  child: Text('Deutsch'),
                                ),
                              ],
                              onChanged: (value) {
                                if (value == null) {
                                  return;
                                }
                                setSheetState(() => languageCode = value);
                                controller.updatePreferences(
                                  controller.preferences.copyWith(
                                    languageCode: value,
                                  ),
                                );
                              },
                            ),
                          ),
                        ),
                        const _ProfileMenuDivider(),
                        _ProfileMenuTile(
                          icon: Icons.notifications_active_rounded,
                          title: 'Activeaza notificari',
                          subtitle: 'Hrana, medicamente, vaccinuri si stocuri',
                          onTap: () {
                            requestNotifications();
                          },
                        ),
                        _ProfileMenuTile(
                          icon: Icons.send_rounded,
                          title: 'Trimite notificare test',
                          subtitle: 'Verifica rapid canalul Android',
                          onTap: () {
                            controller.sendTestNotification();
                          },
                        ),
                        _ProfileMenuTile(
                          icon: Icons.phone_in_talk_rounded,
                          title: 'Numere utile',
                          subtitle: 'Urgente si contacte pediatrice',
                          onTap: () => navigateTo('/useful-numbers'),
                        ),
                        _ProfileMenuTile(
                          icon: Icons.backup_rounded,
                          title: 'Backup Google Drive',
                          subtitle: 'Export, import si sincronizare cloud',
                          onTap: () => navigateTo('/backup'),
                        ),
                        _ProfileMenuTile(
                          icon: Icons.article_rounded,
                          title: 'Articole si resurse',
                          subtitle: 'Biblioteca educationala',
                          onTap: () => navigateTo('/resources'),
                        ),
                        const _ProfileMenuDivider(),
                        _ProfileMenuTile(
                          icon: session == null || session.isGuest
                              ? Icons.login_rounded
                              : Icons.logout_rounded,
                          title: session == null || session.isGuest
                              ? 'Login / creeaza cont'
                              : 'Logout',
                          subtitle: session == null || session.isGuest
                              ? 'Conecteaza un cont pentru sync si PRO'
                              : 'Inchide sesiunea curenta',
                          isDestructive: session != null && !session.isGuest,
                          onTap: () async {
                            if (session == null || session.isGuest) {
                              navigateTo('/auth');
                              return;
                            }
                            await controller.signOut();
                            if (sheetContext.mounted) {
                              Navigator.of(sheetContext).pop();
                            }
                          },
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          );
        },
      );
    },
  );
}

String _profileStatusLabel(
    bool hasProAccess, bool isGuest, String? planStatus) {
  if (hasProAccess) {
    return planStatus == 'trialing' ? 'TRIAL PRO' : 'PRO';
  }
  if (isGuest) {
    return 'GUEST';
  }
  return 'FREE';
}

class _ProfileStatusPill extends StatelessWidget {
  const _ProfileStatusPill({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.2),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: Colors.white24),
      ),
      child: Text(
        label,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 11,
          fontWeight: FontWeight.w900,
          letterSpacing: 0.4,
        ),
      ),
    );
  }
}

class _ProfileMenuTile extends StatelessWidget {
  const _ProfileMenuTile({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
    this.isDestructive = false,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;
  final bool isDestructive;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final color = isDestructive ? palette.danger : palette.primary;
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Container(
        width: 42,
        height: 42,
        decoration: BoxDecoration(
          color: isDestructive ? palette.dangerSoft : palette.primarySoft,
          borderRadius: BorderRadius.circular(15),
        ),
        child: Icon(icon, color: color),
      ),
      title: Text(
        title,
        style: TextStyle(
          fontWeight: FontWeight.w900,
          color: isDestructive ? palette.danger : palette.textPrimary,
        ),
      ),
      subtitle: Text(
        subtitle,
        style: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w600,
          color: palette.textSecondary,
        ),
      ),
      trailing: Icon(Icons.chevron_right_rounded, color: palette.textSecondary),
      onTap: onTap,
    );
  }
}

class _ProfileMenuDivider extends StatelessWidget {
  const _ProfileMenuDivider();

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Divider(color: palette.surfaceBorder, height: 1),
    );
  }
}

class PageActionFooter extends StatelessWidget {
  const PageActionFooter({
    super.key,
    required this.onBack,
    this.backLabel = 'Inapoi',
    this.actionLabel,
    this.actionIcon = Icons.add_rounded,
    this.onAction,
    this.actionDisabled = false,
    this.actionLoading = false,
  });

  final VoidCallback onBack;
  final String backLabel;
  final String? actionLabel;
  final IconData actionIcon;
  final VoidCallback? onAction;
  final bool actionDisabled;
  final bool actionLoading;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final showAction = actionLabel != null && onAction != null;

    return Container(
      decoration: BoxDecoration(
        color: palette.surface.withValues(alpha: 0.97),
        border: Border(top: BorderSide(color: palette.surfaceBorder)),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.6),
            blurRadius: 22,
            offset: const Offset(0, -7),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Align(
          alignment: Alignment.center,
          heightFactor: 1,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(14, 10, 14, 10),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 760),
              child: Row(
                children: [
                  InkWell(
                    onTap: onBack,
                    borderRadius: BorderRadius.circular(16),
                    child: Ink(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(16),
                        color: palette.mutedSurface,
                        border: Border.all(color: palette.surfaceBorder),
                      ),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.arrow_back_rounded,
                            color: palette.textPrimary,
                            size: 20,
                          ),
                          const SizedBox(height: 2),
                          Text(
                            backLabel,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w900,
                              color: palette.textPrimary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (showAction) ...[
                    const SizedBox(width: 12),
                    Expanded(
                      child: FilledButton.icon(
                        onPressed:
                            actionDisabled || actionLoading ? null : onAction,
                        icon: actionLoading
                            ? const SizedBox(
                                width: 18,
                                height: 18,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                ),
                              )
                            : Icon(actionIcon),
                        label: Text(actionLabel!),
                        style: FilledButton.styleFrom(
                          backgroundColor: palette.primary,
                          foregroundColor: Colors.white,
                          disabledBackgroundColor: palette.mutedForeground,
                          padding: const EdgeInsets.symmetric(vertical: 15),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(20),
                          ),
                          textStyle: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.2,
                          ),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class FeatureTitleBlock extends StatelessWidget {
  const FeatureTitleBlock({
    super.key,
    required this.title,
    required this.subtitle,
  });

  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: TextStyle(
            fontSize: 32,
            height: 1.02,
            fontWeight: FontWeight.w900,
            letterSpacing: -0.8,
            color: palette.textPrimary,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          subtitle,
          style: TextStyle(
            fontSize: 15,
            height: 1.25,
            fontWeight: FontWeight.w700,
            color: palette.textSecondary,
          ),
        ),
      ],
    );
  }
}

class AppBrandMark extends StatelessWidget {
  const AppBrandMark({
    super.key,
    this.size = 48,
  });

  final double size;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      width: size,
      height: size,
      padding: EdgeInsets.all(size * 0.16),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(size * 0.28),
        border: Border.all(color: palette.surfaceBorder),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.55),
            blurRadius: 18,
            offset: const Offset(0, 9),
          ),
        ],
      ),
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(size * 0.2),
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [palette.primarySoft, palette.tertiarySoft],
          ),
          border: Border.all(color: palette.primary.withValues(alpha: 0.28)),
        ),
        child: Stack(
          children: [
            Center(
              child: Icon(
                Icons.health_and_safety_rounded,
                color: palette.primary,
                size: size * 0.52,
              ),
            ),
            Positioned(
              right: size * 0.08,
              bottom: size * 0.08,
              child: Icon(
                Icons.child_care_rounded,
                color: palette.warning,
                size: size * 0.25,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class ProfileMenuButton extends StatelessWidget {
  const ProfileMenuButton({
    super.key,
    required this.initial,
    required this.onTap,
  });

  final String initial;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(999),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Stack(
            clipBehavior: Clip.none,
            alignment: Alignment.center,
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [palette.tertiarySoft, palette.primarySoft],
                  ),
                  border: Border.all(
                      color: palette.primary.withValues(alpha: 0.25)),
                  boxShadow: [
                    BoxShadow(
                      color: palette.primary.withValues(alpha: 0.12),
                      blurRadius: 14,
                      offset: const Offset(0, 7),
                    ),
                  ],
                ),
                child: Center(
                  child: Text(
                    initial.characters.first.toUpperCase(),
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w900,
                      color: palette.profileIcon,
                    ),
                  ),
                ),
              ),
              Positioned(
                top: -15,
                child: Text(
                  '👑',
                  style: TextStyle(
                    fontSize: 17,
                    shadows: [
                      Shadow(
                        color: palette.surfaceShadow,
                        offset: const Offset(0, 2),
                        blurRadius: 4,
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(width: 6),
          Icon(
            Icons.keyboard_arrow_down_rounded,
            color: palette.textPrimary,
            size: 22,
          ),
        ],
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
    final rightGlow = palette.warningSoft;

    return Stack(
      fit: StackFit.expand,
      children: [
        DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: palette.backgroundGradient,
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
        ),
        Positioned(
          top: -120,
          left: -70,
          child: _AmbientBlob(
            size: 230,
            color: leftGlow.withValues(alpha: 0.72),
          ),
        ),
        Positioned(
          right: -125,
          top: 170,
          child: _AmbientBlob(
            size: 300,
            color: rightGlow.withValues(alpha: 0.42),
          ),
        ),
        Positioned(
          left: -120,
          bottom: 80,
          child: _SoftLoop(color: palette.primary.withValues(alpha: 0.08)),
        ),
        child,
      ],
    );
  }
}

class BabyAvatar extends StatelessWidget {
  const BabyAvatar({
    super.key,
    required this.name,
    required this.isFemale,
    this.size = 72,
  });

  final String name;
  final bool isFemale;
  final double size;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final colors =
        isFemale ? palette.femaleAvatarGradient : palette.maleAvatarGradient;
    final border =
        isFemale ? palette.femaleAvatarBorder : palette.maleAvatarBorder;

    return Container(
      width: size,
      height: size,
      padding: EdgeInsets.all(size * 0.08),
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: palette.surface,
        border: Border.all(color: border, width: 1.4),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.5),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: DecoratedBox(
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: colors,
          ),
        ),
        child: Stack(
          alignment: Alignment.center,
          children: [
            Icon(
              Icons.child_care_rounded,
              size: size * 0.42,
              color: isFemale ? palette.secondary : palette.primary,
            ),
            Positioned(
              right: size * 0.2,
              bottom: size * 0.2,
              child: Text(
                name.characters.first.toUpperCase(),
                style: TextStyle(
                  fontSize: size * 0.22,
                  fontWeight: FontWeight.w900,
                  color: palette.textPrimary.withValues(alpha: 0.42),
                ),
              ),
            ),
          ],
        ),
      ),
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

    return GestureDetector(
      onTap: onTap,
      child: SizedBox(
        width: 106,
        child: Column(
          children: [
            Stack(
              clipBehavior: Clip.none,
              children: [
                BabyAvatar(name: child.name, isFemale: isFemale, size: 78),
                Positioned(
                  right: 2,
                  bottom: 0,
                  child: _StatusBubble(
                    icon: child.isSleeping
                        ? Icons.bedtime_rounded
                        : Icons.wb_sunny_rounded,
                    color:
                        child.isSleeping ? palette.secondary : palette.warning,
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

    return GestureDetector(
      onTap: onTap,
      child: SizedBox(
        width: 68,
        child: Column(
          children: [
            BabyAvatar(name: child.name, isFemale: isFemale, size: 50),
            const SizedBox(height: 6),
            Text(
              child.name,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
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
        width: 74,
        child: Column(
          children: [
            Container(
              width: 50,
              height: 50,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: palette.addButtonFill,
                border: Border.all(color: palette.addButtonBorder),
              ),
              child: Icon(
                Icons.add_rounded,
                color: palette.addButtonText,
                size: 24,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'Adaugă',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                color: palette.addButtonText,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _RoundIconButton extends StatelessWidget {
  const _RoundIconButton({
    required this.icon,
    required this.onTap,
  });

  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(999),
      child: Container(
        width: 42,
        height: 42,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: palette.surface,
          border: Border.all(color: palette.surfaceBorder),
        ),
        child: Icon(icon, color: palette.textPrimary, size: 20),
      ),
    );
  }
}

class _StatusBubble extends StatelessWidget {
  const _StatusBubble({
    required this.icon,
    required this.color,
  });

  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return Container(
      width: 26,
      height: 26,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: color,
        border: Border.all(color: palette.surface, width: 2),
      ),
      child: Icon(icon, size: 13, color: Colors.white),
    );
  }
}

class _AmbientBlob extends StatelessWidget {
  const _AmbientBlob({
    required this.size,
    required this.color,
  });

  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: color,
      ),
    );
  }
}

class _SoftLoop extends StatelessWidget {
  const _SoftLoop({required this.color});

  final Color color;

  @override
  Widget build(BuildContext context) {
    return Transform.rotate(
      angle: -0.5,
      child: Container(
        width: 260,
        height: 160,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(120),
          border: Border.all(color: color, width: 44),
        ),
      ),
    );
  }
}
