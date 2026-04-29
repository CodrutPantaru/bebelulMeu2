import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/auth/presentation/auth_page.dart';
import 'package:bebelul_meu_mobile/features/backup/presentation/backup_page.dart';
import 'package:bebelul_meu_mobile/features/children/presentation/manage_children_page.dart';
import 'package:bebelul_meu_mobile/features/config/presentation/config_page.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:bebelul_meu_mobile/features/resources/presentation/resources_page.dart';
import 'package:bebelul_meu_mobile/features/settings/presentation/static_info_page.dart';
import 'package:bebelul_meu_mobile/features/settings/presentation/upgrade_page.dart';
import 'package:bebelul_meu_mobile/features/useful_numbers/presentation/useful_numbers_page.dart';
import 'package:flutter/material.dart';

class SettingsHubPage extends StatelessWidget {
  const SettingsHubPage({super.key});

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;
    final session = controller.authSession;

    return FeaturePageScaffold(
      title: 'Profil',
      subtitle: 'Cont, setari, legal, resurse si instrumente de suport.',
      maxWidth: 760,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _AccountCard(
            email: session?.email ?? 'Mod local',
            label: session == null
                ? 'Fara sesiune'
                : session.isGuest
                    ? 'Guest'
                    : session.plan.toUpperCase(),
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute<void>(builder: (_) => const AuthPage()),
            ),
          ),
          const SizedBox(height: 18),
          _SettingsSection(
            title: 'Aplicatie',
            items: [
              _SettingsItem(
                icon: Icons.child_care_rounded,
                title: 'Copii',
                subtitle: 'Adauga, editeaza si schimba copilul activ.',
                onTap: () => _push(context, const ManageChildrenPage()),
              ),
              _SettingsItem(
                icon: Icons.tune_rounded,
                title: 'Config',
                subtitle: 'Tema, unitati, notificari si preferinte.',
                onTap: () => _push(context, const ConfigPage()),
              ),
              _SettingsItem(
                icon: Icons.backup_rounded,
                title: 'Data backup',
                subtitle: 'Export, import si sincronizare Google Drive.',
                onTap: () => _push(
                  context,
                  BackupPage(onReload: controller.load),
                ),
              ),
              _SettingsItem(
                icon: Icons.workspace_premium_rounded,
                title: 'Upgrade PRO',
                subtitle: controller.hasProAccess
                    ? 'Acces PRO activ local.'
                    : 'Beneficii, trial si status plan.',
                onTap: () => _push(context, const UpgradePage()),
              ),
            ],
          ),
          const SizedBox(height: 18),
          _SettingsSection(
            title: 'Continut si suport',
            items: [
              _SettingsItem(
                icon: Icons.article_rounded,
                title: 'Resources',
                subtitle: 'Articole, topic hubs si cautare.',
                onTap: () => _push(context, const ResourcesPage()),
              ),
              _SettingsItem(
                icon: Icons.call_rounded,
                title: 'Contact',
                subtitle: 'Canale de suport si feedback.',
                onTap: () => _push(
                  context,
                  const StaticInfoPage(kind: StaticInfoKind.contact),
                ),
              ),
              _SettingsItem(
                icon: Icons.phone_in_talk_rounded,
                title: 'Numere utile',
                subtitle: 'Urgente si contacte pediatrice.',
                onTap: () => _push(context, const UsefulNumbersPage()),
              ),
              _SettingsItem(
                icon: Icons.new_releases_rounded,
                title: 'Changelog',
                subtitle: 'Ce s-a schimbat in versiunea Flutter.',
                onTap: () => _push(
                  context,
                  const StaticInfoPage(kind: StaticInfoKind.changelog),
                ),
              ),
            ],
          ),
          const SizedBox(height: 18),
          _SettingsSection(
            title: 'Legal si editorial',
            items: [
              _SettingsItem(
                icon: Icons.info_outline_rounded,
                title: 'About',
                subtitle: 'Misiune si limitele aplicatiei.',
                onTap: () => _push(
                  context,
                  const StaticInfoPage(kind: StaticInfoKind.about),
                ),
              ),
              _SettingsItem(
                icon: Icons.privacy_tip_outlined,
                title: 'Privacy',
                subtitle: 'Date locale, backup si confidentialitate.',
                onTap: () => _push(
                  context,
                  const StaticInfoPage(kind: StaticInfoKind.privacy),
                ),
              ),
              _SettingsItem(
                icon: Icons.gavel_rounded,
                title: 'Terms',
                subtitle: 'Conditii de utilizare.',
                onTap: () => _push(
                  context,
                  const StaticInfoPage(kind: StaticInfoKind.terms),
                ),
              ),
              _SettingsItem(
                icon: Icons.medical_information_outlined,
                title: 'Medical disclaimer',
                subtitle: 'Aplicatia nu inlocuieste medicul.',
                onTap: () => _push(
                  context,
                  const StaticInfoPage(kind: StaticInfoKind.medicalDisclaimer),
                ),
              ),
              _SettingsItem(
                icon: Icons.fact_check_outlined,
                title: 'Politica editoriala',
                subtitle: 'Cum tratam continutul educational.',
                onTap: () => _push(
                  context,
                  const StaticInfoPage(kind: StaticInfoKind.editorialPolicy),
                ),
              ),
            ],
          ),
          const SizedBox(height: 18),
          OutlinedButton.icon(
            onPressed: session == null ? null : controller.signOut,
            icon: Icon(Icons.logout_rounded, color: palette.danger),
            label: Text(
              'Sign out',
              style: TextStyle(color: palette.danger),
            ),
          ),
        ],
      ),
    );
  }

  void _push(BuildContext context, Widget page) {
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));
  }
}

class _AccountCard extends StatelessWidget {
  const _AccountCard({
    required this.email,
    required this.label,
    required this.onTap,
  });

  final String email;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(28),
        child: Ink(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(28),
            gradient: LinearGradient(colors: palette.primaryGradient),
            boxShadow: [
              BoxShadow(
                color: palette.primary.withValues(alpha: 0.28),
                blurRadius: 20,
                offset: const Offset(0, 10),
              ),
            ],
          ),
          child: Row(
            children: [
              const CircleAvatar(
                radius: 28,
                backgroundColor: Colors.white24,
                child: Icon(Icons.person_rounded, color: Colors.white),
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
                    const SizedBox(height: 4),
                    Text(
                      label,
                      style: const TextStyle(
                        color: Colors.white70,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right_rounded, color: Colors.white),
            ],
          ),
        ),
      ),
    );
  }
}

class _SettingsSection extends StatelessWidget {
  const _SettingsSection({
    required this.title,
    required this.items,
  });

  final String title;
  final List<_SettingsItem> items;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(26),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w900,
              color: palette.textPrimary,
            ),
          ),
          const SizedBox(height: 10),
          for (final item in items) item,
        ],
      ),
    );
  }
}

class _SettingsItem extends StatelessWidget {
  const _SettingsItem({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Container(
        width: 42,
        height: 42,
        decoration: BoxDecoration(
          color: palette.primarySoft,
          borderRadius: BorderRadius.circular(15),
        ),
        child: Icon(icon, color: palette.primary),
      ),
      title: Text(
        title,
        style: TextStyle(
          fontWeight: FontWeight.w900,
          color: palette.textPrimary,
        ),
      ),
      subtitle: Text(
        subtitle,
        style: TextStyle(
          fontWeight: FontWeight.w600,
          color: palette.textSecondary,
        ),
      ),
      trailing: Icon(Icons.chevron_right_rounded, color: palette.textSecondary),
      onTap: onTap,
    );
  }
}
