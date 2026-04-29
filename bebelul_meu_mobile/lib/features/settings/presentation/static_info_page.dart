import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:flutter/material.dart';

enum StaticInfoKind {
  about,
  privacy,
  terms,
  contact,
  medicalDisclaimer,
  editorialPolicy,
  changelog,
}

class StaticInfoPage extends StatelessWidget {
  const StaticInfoPage({
    super.key,
    required this.kind,
  });

  final StaticInfoKind kind;

  @override
  Widget build(BuildContext context) {
    final data = _dataFor(kind);
    final palette = context.dashboardPalette;

    return FeaturePageScaffold(
      title: data.title,
      subtitle: data.subtitle,
      maxWidth: 760,
      child: Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: palette.surface,
          borderRadius: BorderRadius.circular(28),
          border: Border.all(color: palette.surfaceBorder),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (final section in data.sections) ...[
              Text(
                section.title,
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: palette.textPrimary,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                section.body,
                style: TextStyle(
                  fontSize: 14,
                  height: 1.45,
                  fontWeight: FontWeight.w600,
                  color: palette.textSecondary,
                ),
              ),
              const SizedBox(height: 18),
            ],
          ],
        ),
      ),
    );
  }

  _StaticPageData _dataFor(StaticInfoKind kind) {
    return switch (kind) {
      StaticInfoKind.about => const _StaticPageData(
          title: 'About',
          subtitle: 'Bebelul Meu pentru Android Flutter.',
          sections: [
            _StaticSection(
              title: 'Misiune',
              body:
                  'Aplicatia ajuta parintii sa urmareasca hranirea, somnul, scutecele, vaccinurile, cresterea, tratamentele si resursele importante intr-un singur loc.',
            ),
            _StaticSection(
              title: 'Versiunea Flutter',
              body:
                  'Aceasta migratie inlocuieste PWA-ul Angular cu un client Android nativ Flutter, pastrand datele local si pregatind sincronizarea prin backup.',
            ),
          ],
        ),
      StaticInfoKind.privacy => const _StaticPageData(
          title: 'Privacy',
          subtitle: 'Date locale si controlul parintelui.',
          sections: [
            _StaticSection(
              title: 'Date stocate',
              body:
                  'Datele copilului, jurnalele si preferintele sunt salvate local pe dispozitiv. Backup-ul Google Drive este declansat explicit de utilizator.',
            ),
            _StaticSection(
              title: 'Cont',
              body:
                  'Ecranele de autentificare sunt portate in Flutter. Integrarea Supabase reala se poate activa prin repository-ul de auth fara sa schimbe UI-ul.',
            ),
          ],
        ),
      StaticInfoKind.terms => const _StaticPageData(
          title: 'Terms',
          subtitle: 'Conditii de utilizare.',
          sections: [
            _StaticSection(
              title: 'Utilizare',
              body:
                  'Aplicatia este un instrument de organizare personala si continut educational. Utilizatorul ramane responsabil pentru corectitudinea datelor introduse.',
            ),
            _StaticSection(
              title: 'Limitari',
              body:
                  'Nu garantam disponibilitatea neintrrupta a serviciilor externe precum Google Drive sau viitoare servicii backend.',
            ),
          ],
        ),
      StaticInfoKind.contact => const _StaticPageData(
          title: 'Contact',
          subtitle: 'Feedback si suport.',
          sections: [
            _StaticSection(
              title: 'Suport',
              body:
                  'Pentru feedback, bug reports sau cereri de export, foloseste adresa de suport configurata pentru produs.',
            ),
            _StaticSection(
              title: 'Urgente',
              body:
                  'Pentru urgente medicale foloseste 112 sau numerele salvate in pagina Numere utile.',
            ),
          ],
        ),
      StaticInfoKind.medicalDisclaimer => const _StaticPageData(
          title: 'Medical disclaimer',
          subtitle: 'Aplicatia nu inlocuieste medicul.',
          sections: [
            _StaticSection(
              title: 'Continut educational',
              body:
                  'Informatiile din aplicatie sunt orientative. Pentru diagnostic, tratament sau simptome acute, contacteaza pediatrul sau serviciile de urgenta.',
            ),
            _StaticSection(
              title: 'Tratamente',
              body:
                  'Dozele, frecventele si medicamentele trebuie confirmate de medic sau prospect. Aplicatia doar te ajuta sa notezi administrarea.',
            ),
          ],
        ),
      StaticInfoKind.editorialPolicy => const _StaticPageData(
          title: 'Politica editoriala',
          subtitle: 'Reguli pentru continutul educational.',
          sections: [
            _StaticSection(
              title: 'Surse',
              body:
                  'Articolele sunt structurate ca ghiduri educationale si trebuie revizuite periodic fata de surse pediatrice publice si recomandari locale.',
            ),
            _StaticSection(
              title: 'Actualizari',
              body:
                  'Cand recomandarile medicale se schimba, continutul trebuie actualizat si marcat prin changelog.',
            ),
          ],
        ),
      StaticInfoKind.changelog => const _StaticPageData(
          title: 'Changelog',
          subtitle: 'Migratia Flutter.',
          sections: [
            _StaticSection(
              title: '1.0.0 Flutter',
              body:
                  'Dashboard nou, dark mode, vaccinuri, tracking complet, resurse, setari, backup, timeline, inventare si flowuri legal/auth portate in Android.',
            ),
            _StaticSection(
              title: 'Compatibilitate',
              body:
                  'Datele locale sunt pastrate in SharedPreferences si incluse in exportul de backup.',
            ),
          ],
        ),
    };
  }
}

class _StaticPageData {
  const _StaticPageData({
    required this.title,
    required this.subtitle,
    required this.sections,
  });

  final String title;
  final String subtitle;
  final List<_StaticSection> sections;
}

class _StaticSection {
  const _StaticSection({
    required this.title,
    required this.body,
  });

  final String title;
  final String body;
}
