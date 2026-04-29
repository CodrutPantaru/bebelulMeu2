import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/auth/presentation/auth_page.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:flutter/material.dart';

class UpgradePage extends StatelessWidget {
  const UpgradePage({super.key});

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;

    return FeaturePageScaffold(
      title: 'Upgrade PRO',
      subtitle: 'Plan, trial si acces la modulele premium.',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(30),
              gradient: LinearGradient(colors: palette.primaryGradient),
              boxShadow: [
                BoxShadow(
                  color: palette.primary.withValues(alpha: 0.28),
                  blurRadius: 22,
                  offset: const Offset(0, 12),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  controller.hasProAccess ? 'PRO activ' : 'Bebelul Meu PRO',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 26,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Rapoarte avansate, tratamente, diversificare, crestere, dentitie, backup si teme viitoare.',
                  style: TextStyle(
                    color: Colors.white70,
                    height: 1.35,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 18),
                FilledButton(
                  onPressed: () async {
                    await controller.activateLocalTrial();
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Trial local activat.')),
                      );
                    }
                  },
                  style: FilledButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: palette.primary,
                  ),
                  child: Text(
                    controller.hasProAccess
                        ? 'Actualizeaza status'
                        : 'Porneste trial local',
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          const _FeatureList(
            features: [
              'Rapoarte saptamanale si insight-uri',
              'Planificare vaccinuri si tratamente',
              'Jurnal complet de hranire, somn, scutece si temperatura',
              'Stocuri pentru formula, scutece si medicamente',
              'Biblioteca de articole si topic hubs',
              'Backup si restore pentru date',
            ],
          ),
          const SizedBox(height: 18),
          OutlinedButton.icon(
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute<void>(builder: (_) => const AuthPage()),
            ),
            icon: const Icon(Icons.login_rounded),
            label: const Text('Conecteaza contul'),
          ),
        ],
      ),
    );
  }
}

class _FeatureList extends StatelessWidget {
  const _FeatureList({required this.features});

  final List<String> features;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(26),
        border: Border.all(color: palette.surfaceBorder),
      ),
      child: Column(
        children: [
          for (final feature in features)
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: Icon(Icons.check_circle_rounded, color: palette.success),
              title: Text(
                feature,
                style: TextStyle(
                  fontWeight: FontWeight.w800,
                  color: palette.textPrimary,
                ),
              ),
            ),
        ],
      ),
    );
  }
}
